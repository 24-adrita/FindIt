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
const LEGACY_KEYS = ["findit_token", "findit_user", "token", "user", "findit_has_session"];
const AUTH_CHANNEL_NAME = "findit_auth_sync";
const PROTECTED_PATH_PREFIXES = ["/my-claims", "/admin"];

function isProtectedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return PROTECTED_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function clearClientAuthStorage(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(TOKEN_KEY);
    for (const key of LEGACY_KEYS) {
      localStorage.removeItem(key);
    }
    sessionStorage.removeItem(TOKEN_KEY);
    for (const key of LEGACY_KEYS) {
      sessionStorage.removeItem(key);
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
  tokenValue?: string | null
): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  try {
    const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channel.postMessage({ type, senderId, token: tokenValue || null, ts: Date.now() });
    channel.close();
  } catch {
    // Ignore BroadcastChannel errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const instanceIdRef = useRef<string>("");
  const authEpochRef = useRef(0);
  const isLoggingOutRef = useRef(false);
  const verifyAbortRef = useRef<AbortController | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!instanceIdRef.current) {
      instanceIdRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }, []);

  const verifyAndRestoreSession = useCallback(async (): Promise<UserProfile | null> => {
    if (typeof window === "undefined") {
      setIsLoading(false);
      return null;
    }

    verifyAbortRef.current?.abort();
    const controller = new AbortController();
    verifyAbortRef.current = controller;

    const epoch = ++authEpochRef.current;
    const storedToken = localStorage.getItem(TOKEN_KEY);

    if (!storedToken) {
      if (epoch === authEpochRef.current) {
        setUser(null);
        setToken(null);
        setIsLoading(false);
      }
      return null;
    }

    try {
      const profile = await fetchCurrentUser(storedToken, controller.signal);
      if (
        controller.signal.aborted ||
        epoch !== authEpochRef.current ||
        isLoggingOutRef.current
      ) {
        return null;
      }
      // Guard against stale token mismatch in storage while fetch was in flight
      if (localStorage.getItem(TOKEN_KEY) !== storedToken) {
        return null;
      }
      setToken(storedToken);
      setUser(profile);
      setIsLoading(false);
      return profile;
    } catch (err) {
      if (controller.signal.aborted || epoch !== authEpochRef.current) {
        return null;
      }
      const isAuthRejection =
        err instanceof ApiError && (err.status === 401 || err.status === 403);
      if (isAuthRejection) {
        console.warn("Stored session is invalid, expired, or revoked. Clearing session.", err);
        clearClientAuthStorage();
        setUser(null);
        setToken(null);
      } else {
        // Transient network/unload abort: do not destroy valid stored token on server or client
        console.warn("Session verification could not complete:", err);
        setUser(null);
        setToken(null);
      }
      setIsLoading(false);
      return null;
    }
  }, []);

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
      localStorage.setItem(TOKEN_KEY, res.token);
      if (epoch !== authEpochRef.current) return;
      setToken(res.token);
      setUser(res.user);
      setIsLoading(false);
      broadcastAuthMessage("login", instanceIdRef.current, res.token);
    }
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const res: AuthResponse = await loginUser(credentials);
    await applyAuthenticatedSession(res);
  };

  const register = async (userData: {
    name: string;
    email: string;
    password: string;
    studentId?: string;
    phone?: string;
  }) => {
    const res: AuthResponse = await registerUser(userData);
    await applyAuthenticatedSession(res);
  };

  const googleLogin = async (payload?: {
    credential?: string;
    accessToken?: string;
    email?: string;
    name?: string;
  }) => {
    const res: AuthResponse = await googleLoginUser(payload);
    await applyAuthenticatedSession(res);
  };

  const logout = useCallback(
    async (options: LogoutOptions = {}) => {
      const { redirect = true, reason = "logout" } = options;
      isLoggingOutRef.current = true;
      verifyAbortRef.current?.abort();
      authEpochRef.current += 1;

      const tokenToRevoke =
        token || (typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null);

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

  // Sync logout / account switch across browser tabs, bfcache restores, and global 401 responses
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY || e.key === null) {
        if (!e.newValue) {
          authEpochRef.current += 1;
          setToken(null);
          setUser(null);
          setIsLoading(false);
          if (isProtectedPath(pathname)) {
            router.replace("/login?loggedOut=1");
          }
        } else {
          void verifyAndRestoreSession();
        }
      }
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        void verifyAndRestoreSession();
      }
    };

    const handleSessionInvalidated = () => {
      if (!isLoggingOutRef.current) {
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
          authEpochRef.current += 1;
          clearClientAuthStorage();
          setToken(null);
          setUser(null);
          setIsLoading(false);
          if (isProtectedPath(pathname)) {
            router.replace("/login?loggedOut=1");
          }
        } else if (payload.type === "login") {
          void verifyAndRestoreSession();
        }
      };
    }

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("findit:session-invalidated", handleSessionInvalidated);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("pageshow", handlePageShow);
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
