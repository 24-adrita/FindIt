"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { useAuth } from "../../context/AuthContext";

const INPUT_CLASS =
  "w-full h-11 px-3.5 bg-[#ECE8DE] border border-[#DDD7CB] rounded-lg text-[14px] text-[#1E2420] placeholder:text-[#636C66] placeholder:opacity-100 focus:bg-[#FAF8F4] focus:outline-none focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 transition-all duration-150";

function getSafeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/login")) {
    return "/";
  }
  return raw;
}

function LoginPageContent() {
  const { user, isLoading: authLoading, login, register, googleLogin } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = searchParams.get("tab") === "register" ? "register" : "login";
  const redirectTarget = getSafeRedirect(searchParams.get("redirect"));
  const loggedOutFlag = searchParams.get("loggedOut") === "1";
  const expiredFlag = searchParams.get("reason") === "expired";

  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(redirectTarget);
    }
  }, [authLoading, user, redirectTarget, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (document.getElementById("google-gsi-client")) return;

    const script = document.createElement("script");
    script.id = "google-gsi-client";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }, []);

  const resetAlerts = () => {
    setError(null);
    setSuccessMsg(null);
  };

  const handleTabChange = (newTab: "login" | "register") => {
    resetAlerts();
    setPassword("");
    setTab(newTab);
  };

  const handleGoogleSignIn = () => {
    resetAlerts();

    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!googleClientId) {
      setError("Google Sign-In is not configured on this server.");
      return;
    }

    if (!window.google?.accounts) {
      setError("Google Sign-In is still loading. Please wait a second and try again.");
      return;
    }

    setIsGoogleLoading(true);

    if (window.google.accounts.oauth2) {
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: "openid email profile",
          callback: async (tokenResponse) => {
            if (tokenResponse.error) {
              setIsGoogleLoading(false);
              if (tokenResponse.error !== "popup_closed_by_user") {
                setError(tokenResponse.error_description || "Google sign-in was canceled.");
              }
              return;
            }

            if (tokenResponse.access_token) {
              try {
                await googleLogin({ accessToken: tokenResponse.access_token });
                setSuccessMsg("Signed in with Google! Redirecting...");
                router.replace(redirectTarget);
              } catch (err: unknown) {
                setError(
                  err instanceof Error ? err.message : "Failed to authenticate with Google."
                );
              } finally {
                setIsGoogleLoading(false);
              }
            } else {
              setIsGoogleLoading(false);
            }
          },
          error_callback: (err) => {
            setIsGoogleLoading(false);
            if (err?.type === "popup_failed_to_open") {
              setError("Google Sign-In popup was blocked. Please allow popups and try again.");
            } else if (err?.type !== "popup_closed") {
              setError(err?.message || "Google sign-in could not be completed.");
            }
          },
        });

        tokenClient.requestAccessToken({ prompt: "select_account" });
        return;
      } catch (err) {
        console.error("Error launching Google OAuth2 token client:", err);
      }
    }

    setIsGoogleLoading(false);
    setError("Google Sign-In is unavailable right now. Please sign in with email.");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAlerts();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setIsLoading(true);
    try {
      await login({ email: cleanEmail, password });
      setSuccessMsg("Signed in successfully! Redirecting...");
      router.replace(redirectTarget);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid email or password.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAlerts();

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    try {
      await register({
        name: cleanName,
        email: cleanEmail,
        password,
        studentId: studentId.trim(),
        phone: phone.trim(),
      });
      setSuccessMsg("Account created! Redirecting...");
      router.replace(redirectTarget);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const googleLogo = (
    <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F0EA] text-[#1E2420]">
      <Navbar />

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 lg:py-14 page-enter">
        <div className="w-full max-w-md space-y-5">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-[#464E49] hover:text-[#1E2420] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to FindIt</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECE8DE] border border-[#DDD7CB] text-[11px] font-semibold uppercase tracking-wider text-[#245B45]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Session</span>
            </span>
          </div>

          {loggedOutFlag && !error && !successMsg && (
            <div className="p-3.5 rounded-xl bg-[#E2F0E4] border border-[#245B45]/25 text-[#0B2B1D] text-[13px] font-medium flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#245B45] shrink-0" />
              <span>You have been signed out cleanly. Sign in below to continue.</span>
            </div>
          )}

          {expiredFlag && !error && !successMsg && (
            <div className="p-3.5 rounded-xl bg-[#F9EBD2] border border-[#B89B63]/45 text-[#3B2804] text-[13px] font-medium flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#996B1D] shrink-0" />
              <span>Your previous session expired or was revoked. Please sign in again.</span>
            </div>
          )}

          <div className="bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] shadow-md p-7 sm:p-8 space-y-6">
            <div>
              <h1 className="font-headline text-[28px] leading-tight font-semibold text-[#1E2420]">
                {tab === "login" ? "Sign In to FindIt" : "Create Your Account"}
              </h1>
              <p className="text-[14px] text-[#464E49] mt-1">
                {tab === "login"
                  ? "Welcome back to the Sylhet lost & found recovery network."
                  : "Join FindIt to post reports, track matches, and verify claims."}
              </p>
            </div>

            {/* Tab Switcher */}
            <div className="flex p-1 bg-[#ECE8DE] rounded-lg border border-[#DDD7CB]">
              <button
                type="button"
                onClick={() => handleTabChange("login")}
                className={`flex-1 py-2 text-[13px] font-medium rounded-md transition cursor-pointer ${
                  tab === "login"
                    ? "bg-[#245B45] text-[#F5F2EB] shadow-xs"
                    : "text-[#464E49] hover:text-[#1E2420]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("register")}
                className={`flex-1 py-2 text-[13px] font-medium rounded-md transition cursor-pointer ${
                  tab === "register"
                    ? "bg-[#245B45] text-[#F5F2EB] shadow-xs"
                    : "text-[#464E49] hover:text-[#1E2420]"
                }`}
              >
                Create account
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FCE2DF] border border-[#BA1A1A]/35 text-[#520808] text-[13px] font-medium">
                <AlertCircle className="w-4 h-4 text-[#BA1A1A] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#E2F0E4] border border-[#245B45]/25 text-[#0B2B1D] text-[13px] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#245B45] shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div>
              <button
                type="button"
                disabled={isGoogleLoading || isLoading}
                onClick={handleGoogleSignIn}
                className="w-full h-11 px-4 bg-[#FAF8F4] hover:bg-[#ECE8DE] border border-[#DDD7CB] rounded-lg text-[14px] font-medium text-[#1E2420] transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                {isGoogleLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#245B45]/30 border-t-[#245B45] rounded-full animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    {googleLogo}
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 border-t border-[#DDD7CB]" />
                <span className="text-[12px] font-medium text-[#545D57]">or</span>
                <div className="flex-1 border-t border-[#DDD7CB]" />
              </div>
            </div>

            {tab === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#1E2420] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[13px] font-medium text-[#1E2420]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="text-[12px] font-medium text-[#245B45] hover:underline cursor-pointer"
                    >
                      {showLoginPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    className={INPUT_CLASS}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  className="w-full h-11 px-4 mt-1 bg-[#245B45] hover:bg-[#1B4635] text-[#F5F2EB] font-medium text-[14px] rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-[#F5F2EB]/30 border-t-[#F5F2EB] rounded-full animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <span>Sign in</span>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div>
                  <label className="block text-[13px] font-medium text-[#1E2420] mb-1">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#1E2420] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[13px] font-medium text-[#1E2420]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                      className="text-[12px] font-medium text-[#245B45] hover:underline cursor-pointer"
                    >
                      {showRegisterPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <input
                    type={showRegisterPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password (min 6 chars)"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowOptionalFields(!showOptionalFields)}
                    className="text-[12px] font-medium text-[#464E49] hover:text-[#245B45] flex items-center gap-1 cursor-pointer transition"
                  >
                    {showOptionalFields ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                    <span>Student ID &amp; phone (optional)</span>
                  </button>

                  {showOptionalFields && (
                    <div className="mt-2 space-y-2">
                      <input
                        type="text"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="Student / National ID (optional)"
                        className={INPUT_CLASS}
                      />
                      <input
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01711-000000 (optional)"
                        className={INPUT_CLASS}
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  className="w-full h-11 px-4 mt-1 bg-[#245B45] hover:bg-[#1B4635] text-[#F5F2EB] font-medium text-[14px] rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-[#F5F2EB]/30 border-t-[#F5F2EB] rounded-full animate-spin" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <span>Create account</span>
                  )}
                </button>
              </form>
            )}

            {tab === "login" && (
              <div className="pt-4 border-t border-[#DDD7CB]">
                <p className="text-[12px] font-medium text-[#545D57] mb-2">Quick demo login</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetAlerts();
                      setEmail("admin@campus.edu");
                      setPassword("AdminSecure2026!");
                    }}
                    className="h-9 px-3 rounded-lg bg-[#ECE8DE] hover:bg-[#E3DDD0] border border-[#DDD7CB] text-[13px] font-medium text-[#1E2420] transition cursor-pointer"
                  >
                    Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetAlerts();
                      setEmail("tanvir.syl@gmail.com");
                      setPassword("Student2026!");
                    }}
                    className="h-9 px-3 rounded-lg bg-[#ECE8DE] hover:bg-[#E3DDD0] border border-[#DDD7CB] text-[13px] font-medium text-[#1E2420] transition cursor-pointer"
                  >
                    Member
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F3F0EA] text-[#464E49] text-[14px]">
          Loading authentication...
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
