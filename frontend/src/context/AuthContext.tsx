"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  ReactNode,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import { UserProfile, AuthResponse } from "../types/item";
import {
  ApiError,
  COOKIE_SESSION_TOKEN,
  fetchCurrentUser,
  loginUser,
  registerUser,
  googleLoginUser,
  logoutUser,
} from "../services/api";

interface LogoutOptions {
  redirect?: boolean;
  reason?: "logout" | "expired";
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (userData: {
    name: string;
    email: string;
    password: string;
    studentId?: string;
    phone?: string;
  }) => Promise<void>;
  googleLogin: (payload?: {
    credential?: string;
    accessToken?: string;
    email?: string;
    name?: string;
  }) => Promise<void>;
  logout: (options?: LogoutOptions) => Promise<void>;
  refreshSession: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = "findit_auth_token";
const AUTH_PING_KEY = "findit_auth_sync_ping";
const LEGACY_KEYS = [
  "findit_auth_token",
  "findit_token",
  "findit_user",
  "token",
  "user",
  "findit_has_session",
  "findit_auth_cache",
];
const AUTH_CHANNEL_NAME = "findit_auth_sync";
const PROTECTED_PATH_PREFIXES = ["/my-claims", "/admin"];

function isProtectedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return PROTECTED_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function getStoredSessionToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = sessionStorage.getItem(TOKEN_KEY);
    if (!val || val === "null" || val === "undefined") return null;
    return val;
  } catch {
    return null;
  }
}

function clearClientAuthStorage(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    for (const key of LEGACY_KEYS) {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage restriction errors
  }

  // Clear any non-HttpOnly client-visible auth cookies
  try {
    const cookieNames = ["findit_auth_token", "findit_token", "token"];
    for (const name of cookieNames) {
      document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  } catch {
    // Ignore cookie errors
  }

  try {
    const googleAccounts = (
      window as unknown as {
        google?: { accounts?: { id?: { disableAutoSelect?: () => void } } };
      }
    )?.google?.accounts;
    googleAccounts?.id?.disableAutoSelect?.();
  } catch {
    // Ignore GSI errors
  }
}

function broadcastAuthMessage(
  type: "logout" | "login",
  senderId: string,
  userId?: string | null
): void {
  if (typeof window === "undefined") return;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
      channel.postMessage({ type, senderId, userId: userId || null, ts: Date.now() });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
  // Fallback cross-tab ping (never contains tokens or user data)
  try {
    localStorage.setItem(
      AUTH_PING_KEY,
      JSON.stringify({ type, senderId, userId: userId || null, ts: Date.now() })
    );
    localStorage.removeItem(AUTH_PING_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const instanceIdRef = useRef<string>("");
  const authEpochRef = useRef(0);
  const isLoggingOutRef = useRef(false);
  const isAuthenticatingRef = useRef(false);
  const userRef = useRef<UserProfile | null>(null);
  const lastFocusVerifyRef = useRef(0);
  const verifyAbortRef = useRef<AbortController | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const routerRef = useRef(router);
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    routerRef.current = router;
    pathnameRef.current = pathname;
  }, [router, pathname]);

  useEffect(() => {
    if (!instanceIdRef.current) {
      instanceIdRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }, []);

  const verifyAndRestoreSession = useCallback(
    async (options: { silent?: boolean } = {}): Promise<UserProfile | null> => {
      if (typeof window === "undefined") {
        setIsLoading(false);
        return null;
      }
      if (isLoggingOutRef.current || isAuthenticatingRef.current) {
        return null;
      }

      verifyAbortRef.current?.abort();
      const controller = new AbortController();
      verifyAbortRef.current = controller;

      const epoch = ++authEpochRef.current;

      // Always purge legacy localStorage tokens/cached user objects so stale accounts never return
      try {
        for (const key of LEGACY_KEYS) {
          localStorage.removeItem(key);
        }
      } catch {
        // Ignore storage errors
      }

      const storedToken = getStoredSessionToken();
      if (!options.silent) {
        setIsLoading(true);
      }

      try {
        const profile = await fetchCurrentUser(storedToken, controller.signal);
        if (
          controller.signal.aborted ||
          epoch !== authEpochRef.current ||
          isLoggingOutRef.current ||
          isAuthenticatingRef.current
        ) {
          return null;
        }
        // Re-check sessionStorage in case another login/logout mutated it in-flight
        const currentTabToken = getStoredSessionToken();
        if (storedToken && currentTabToken !== storedToken) {
          return null;
        }

        const activeToken = currentTabToken || COOKIE_SESSION_TOKEN;
        setToken(activeToken);
        setUser(profile);
        setIsLoading(false);
        return profile;
      } catch (err) {
        if (
          controller.signal.aborted ||
          epoch !== authEpochRef.current ||
          isLoggingOutRef.current ||
          isAuthenticatingRef.current
        ) {
          return null;
        }

        const isAuthRejection =
          err instanceof ApiError && (err.status === 401 || err.status === 403);
        const hadActiveUser = Boolean(userRef.current);

        if (isAuthRejection) {
          if (storedToken || hadActiveUser) {
            console.warn("Stored session is invalid, expired, or revoked. Clearing session.", err);
          }
          clearClientAuthStorage();
          setUser(null);
          setToken(null);
          setIsLoading(false);

          if ((hadActiveUser || storedToken) && isProtectedPath(pathnameRef.current)) {
            routerRef.current.replace(
              `/login?reason=expired&redirect=${encodeURIComponent(pathnameRef.current || "/")}`
            );
          }
        } else {
          // Never display an unverified profile if session validation fails
          console.warn("Session verification could not complete:", err);
          setUser(null);
          setToken(null);
          setIsLoading(false);
        }
        return null;
      }
    },
    []
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void verifyAndRestoreSession();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      verifyAbortRef.current?.abort();
    };
  }, [verifyAndRestoreSession]);

  const applyAuthenticatedSession = useCallback(async (res: AuthResponse) => {
    verifyAbortRef.current?.abort();
    const epoch = ++authEpochRef.current;
    isLoggingOutRef.current = false;

    // Purge any previous account's credentials/state cleanly before applying the new account
    clearClientAuthStorage();
    setUser(null);
    setToken(null);

    if (res.token && res.user) {
      try {
        sessionStorage.setItem(TOKEN_KEY, res.token);
      } catch {
        // Fallback to HttpOnly cookie session
      }
      if (epoch !== authEpochRef.current) return;
      setToken(res.token);
      setUser(res.user);
      setIsLoading(false);
      broadcastAuthMessage("login", instanceIdRef.current, res.user._id);
    }
  }, []);

  const beginAccountAuthentication = () => {
    verifyAbortRef.current?.abort();
    authEpochRef.current += 1;
    isLoggingOutRef.current = false;
    isAuthenticatingRef.current = true;
    // Clear any prior account's client storage immediately before signing in with a new account
    clearClientAuthStorage();
    setUser(null);
    setToken(null);
  };

  const login = async (credentials: { email: string; password: string }) => {
    beginAccountAuthentication();
    try {
      const res: AuthResponse = await loginUser(credentials);
      await applyAuthenticatedSession(res);
    } finally {
      isAuthenticatingRef.current = false;
    }
  };

  const register = async (userData: {
    name: string;
    email: string;
    password: string;
    studentId?: string;
    phone?: string;
  }) => {
    beginAccountAuthentication();
    try {
      const res: AuthResponse = await registerUser(userData);
      await applyAuthenticatedSession(res);
    } finally {
      isAuthenticatingRef.current = false;
    }
  };

  const googleLogin = async (payload?: {
    credential?: string;
    accessToken?: string;
    email?: string;
    name?: string;
  }) => {
    beginAccountAuthentication();
    try {
      const res: AuthResponse = await googleLoginUser(payload);
      await applyAuthenticatedSession(res);
    } finally {
      isAuthenticatingRef.current = false;
    }
  };

  const logout = useCallback(
    async (options: LogoutOptions = {}) => {
      const { redirect = true, reason = "logout" } = options;
      isLoggingOutRef.current = true;
      isAuthenticatingRef.current = false;
      verifyAbortRef.current?.abort();
      authEpochRef.current += 1;

      const tokenToRevoke = token || getStoredSessionToken();

      clearClientAuthStorage();
      setToken(null);
      setUser(null);
      setIsLoading(false);
      broadcastAuthMessage("logout", instanceIdRef.current);

      // Await server-side JWT blacklisting and HttpOnly cookie revocation before redirecting
      await logoutUser(tokenToRevoke);
      isLoggingOutRef.current = false;

      if (redirect) {
        const loginUrl =
          reason === "expired" ? "/login?reason=expired" : "/login?loggedOut=1";
        router.replace(loginUrl);
      }
    },
    [token, router]
  );

  // Sync logout / account switch across browser tabs, bfcache restores, tab focus, and 401 responses
  useEffect(() => {
    if (typeof window === "undefined") return;

    const applyRemoteLogout = () => {
      authEpochRef.current += 1;
      clearClientAuthStorage();
      setToken(null);
      setUser(null);
      setIsLoading(false);
      if (isProtectedPath(pathname)) {
        router.replace("/login?loggedOut=1");
      }
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === AUTH_PING_KEY && e.newValue) {
        try {
          const payload = JSON.parse(e.newValue) as {
            type?: string;
            senderId?: string;
          };
          if (!payload || payload.senderId === instanceIdRef.current) return;
          if (payload.type === "logout") {
            applyRemoteLogout();
          } else if (payload.type === "login") {
            clearClientAuthStorage();
            setToken(null);
            setUser(null);
            void verifyAndRestoreSession({ silent: true });
          }
        } catch {
          // Ignore malformed ping
        }
        return;
      }

      if (e.key === null) {
        applyRemoteLogout();
      }
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        void verifyAndRestoreSession();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (
        document.visibilityState === "visible" &&
        !isLoggingOutRef.current &&
        !isAuthenticatingRef.current
      ) {
        const now = Date.now();
        if (now - lastFocusVerifyRef.current < 1500) return;
        lastFocusVerifyRef.current = now;
        void verifyAndRestoreSession({ silent: true });
      }
    };

    const handleSessionInvalidated = () => {
      if (!isLoggingOutRef.current && !isAuthenticatingRef.current) {
        void logout({
          redirect: isProtectedPath(pathname) || pathname === "/my-claims" || pathname === "/admin",
          reason: "expired",
        });
      }
    };

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
      channel.onmessage = (event) => {
        const payload = event.data as { type?: string; senderId?: string } | null;
        if (!payload || payload.senderId === instanceIdRef.current) {
          return;
        }
        if (payload.type === "logout") {
          applyRemoteLogout();
        } else if (payload.type === "login") {
          clearClientAuthStorage();
          setToken(null);
          setUser(null);
          void verifyAndRestoreSession({ silent: true });
        }
      };
    }

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("findit:session-invalidated", handleSessionInvalidated);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("findit:session-invalidated", handleSessionInvalidated);
      channel?.close();
    };
  }, [pathname, router, verifyAndRestoreSession, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        googleLogin,
        logout,
        refreshSession: verifyAndRestoreSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
