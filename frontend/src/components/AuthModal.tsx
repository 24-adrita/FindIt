"use client";

import React, { useState } from "react";
import {
  X,
  Lock,
  Mail,
  User,
  Hash,
  Phone,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "login" | "register";
}

function GoogleSignInButton({
  disabled,
  isGoogleLoading,
  onClick,
}: {
  disabled: boolean;
  isGoogleLoading: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full py-2.5 px-4 bg-[#101311] hover:bg-[#1C231E] border border-[#252E27] hover:border-[#38473C] rounded-lg text-xs font-semibold text-[#F3F4EF] transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
    >
      {isGoogleLoading ? (
        <>
          <span className="w-3.5 h-3.5 border-2 border-[#45B58A]/30 border-t-[#45B58A] rounded-full animate-spin" />
          <span>Connecting to Google...</span>
        </>
      ) : (
        <>
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
          <span>Continue with Google</span>
        </>
      )}
    </button>
  );
}

export default function AuthModal({ isOpen, onClose, defaultTab = "login" }: AuthModalProps) {
  const { login, register, googleLogin } = useAuth();
  const [tab, setTab] = useState<"login" | "register">(defaultTab);

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setTab(defaultTab);
      setError(null);
      setSuccessMsg(null);
    }
  }

  if (!isOpen) return null;

  const resetForm = () => {
    setError(null);
    setSuccessMsg(null);
  };

  const handleTabChange = (newTab: "login" | "register") => {
    resetForm();
    setTab(newTab);
  };

  const handleGoogleSignIn = async () => {
    resetForm();
    setIsGoogleLoading(true);
    try {
      await googleLogin({
        credential: "mock-dev-token",
        email: "citizen.google@sylhet.net",
        name: "Google Verified Citizen (Sylhet)",
      });
      setSuccessMsg("Signed in with Google successfully.");
      setTimeout(() => {
        onClose();
        resetForm();
      }, 600);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to sign in with Google.";
      setError(message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login({ email, password });
      setSuccessMsg("Signed in successfully.");
      setTimeout(() => {
        onClose();
        resetForm();
      }, 650);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to sign in. Please verify your credentials.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      setIsLoading(false);
      return;
    }

    try {
      await register({
        name,
        email,
        password,
        studentId,
        phone,
      });
      setSuccessMsg("Account created successfully.");
      setTimeout(() => {
        onClose();
        resetForm();
      }, 650);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Registration failed.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const isLoginTab = tab === "login";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-4xl min-h-[560px] bg-[#161B18] rounded-2xl border border-[#252E27] overflow-hidden flex flex-col md:flex-row text-left text-[#F3F4EF]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-40 p-1.5 text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] rounded-lg transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Pane: Sign In */}
        <div
          className={`w-full md:w-1/2 px-6 py-6 sm:px-8 sm:py-7 flex flex-col justify-between bg-[#161B18] transition-opacity duration-200 ${
            !isLoginTab ? "md:opacity-0 md:pointer-events-none md:invisible" : "opacity-100 visible"
          } ${isLoginTab ? "block" : "hidden md:flex"}`}
        >
          <div>
            <span className="text-xs font-medium text-[#45B58A]">
              Citizen &amp; Admin Access
            </span>
            <h3 className="font-display text-2xl font-semibold text-[#F3F4EF] tracking-tight mt-1">
              Sign In to Find<span className="text-[#45B58A]">It</span>
            </h3>
            <p className="text-xs text-[#9AA49C] mt-1">
              Manage your lost and found reports and track verified matches.
            </p>

            {/* Mobile Tab Toggle */}
            <div className="flex md:hidden p-1 mt-4 bg-[#101311] rounded-lg border border-[#252E27]">
              <button
                type="button"
                onClick={() => handleTabChange("login")}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  tab === "login" ? "bg-[#45B58A] text-[#0D120F]" : "text-[#9AA49C]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("register")}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  tab === "register" ? "bg-[#45B58A] text-[#0D120F]" : "text-[#9AA49C]"
                }`}
              >
                Create Account
              </button>
            </div>

            {error && isLoginTab && (
              <div className="mt-3 flex items-start gap-2.5 p-3 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && isLoginTab && (
              <div className="mt-3 flex items-center gap-2.5 p-3 rounded-lg bg-[#101311] border border-[#45B58A]/40 text-[#45B58A] text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="mt-4">
              <GoogleSignInButton
                disabled={isGoogleLoading || isLoading}
                isGoogleLoading={isGoogleLoading}
                onClick={handleGoogleSignIn}
              />
              <div className="relative flex items-center justify-center my-3.5">
                <div className="border-t border-[#252E27] w-full" />
                <span className="bg-[#161B18] px-3 text-[11px] text-[#6D7870] shrink-0">
                  or continue with email
                </span>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6D7870]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com or admin@campus.edu"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#9AA49C]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="text-[11px] text-[#45B58A] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <>
                        <EyeOff className="w-3 h-3" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" /> Show
                      </>
                    )}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6D7870]" />
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#0D120F]/30 border-t-[#0D120F] rounded-full animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-[#252E27] mt-4">
            <span className="text-[11px] font-medium text-[#6D7870] block mb-2">
              Quick Demo Accounts
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail("admin@campus.edu");
                  setPassword("AdminSecure2026!");
                }}
                className="py-2 px-2.5 rounded-lg border border-[#252E27] bg-[#101311] hover:bg-[#1C231E] hover:border-[#38473C] text-[11px] font-medium text-[#F3F4EF] transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#45B58A]" />
                Demo Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("tanvir.syl@gmail.com");
                  setPassword("Student2026!");
                }}
                className="py-2 px-2.5 rounded-lg border border-[#252E27] bg-[#101311] hover:bg-[#1C231E] hover:border-[#38473C] text-[11px] font-medium text-[#F3F4EF] transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-[#45B58A]" />
                Demo Citizen
              </button>
              <button
                type="button"
                disabled={isGoogleLoading || isLoading}
                onClick={handleGoogleSignIn}
                className="py-2 px-2.5 rounded-lg border border-[#45B58A]/30 bg-[#45B58A]/10 hover:bg-[#45B58A]/18 text-[11px] font-medium text-[#45B58A] transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Google Citizen
              </button>
            </div>
          </div>
        </div>

        {/* Right Pane: Create Account */}
        <div
          className={`w-full md:w-1/2 px-6 py-6 sm:px-8 sm:py-7 flex flex-col justify-between bg-[#161B18] transition-opacity duration-200 ${
            isLoginTab ? "md:opacity-0 md:pointer-events-none md:invisible" : "opacity-100 visible"
          } ${!isLoginTab ? "block" : "hidden md:flex"}`}
        >
          <div>
            <span className="text-xs font-medium text-[#45B58A]">
              New Citizen Account
            </span>
            <h3 className="font-display text-2xl font-semibold text-[#F3F4EF] tracking-tight mt-1">
              Create Find<span className="text-[#45B58A]">It</span> Account
            </h3>
            <p className="text-xs text-[#9AA49C] mt-1">
              Join Sylhet&apos;s verified lost and found recovery network.
            </p>

            {/* Mobile Tab Toggle */}
            <div className="flex md:hidden p-1 mt-4 bg-[#101311] rounded-lg border border-[#252E27]">
              <button
                type="button"
                onClick={() => handleTabChange("login")}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  tab === "login" ? "bg-[#45B58A] text-[#0D120F]" : "text-[#9AA49C]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("register")}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  tab === "register" ? "bg-[#45B58A] text-[#0D120F]" : "text-[#9AA49C]"
                }`}
              >
                Create Account
              </button>
            </div>

            {error && !isLoginTab && (
              <div className="mt-3 flex items-start gap-2.5 p-3 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && !isLoginTab && (
              <div className="mt-3 flex items-center gap-2.5 p-3 rounded-lg bg-[#101311] border border-[#45B58A]/40 text-[#45B58A] text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="mt-3">
              <GoogleSignInButton
                disabled={isGoogleLoading || isLoading}
                isGoogleLoading={isGoogleLoading}
                onClick={handleGoogleSignIn}
              />
              <div className="relative flex items-center justify-center my-3">
                <div className="border-t border-[#252E27] w-full" />
                <span className="bg-[#161B18] px-3 text-[11px] text-[#6D7870] shrink-0">
                  or continue with email
                </span>
              </div>
            </div>

            <form onSubmit={handleRegister} className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6D7870]" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tanvir Ahmed"
                    className="w-full pl-10 pr-4 py-2 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#9AA49C] mb-1">
                    National ID / Ref
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#6D7870]" />
                    <input
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="Optional"
                      className="w-full pl-8 pr-2 py-2 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9AA49C] mb-1">
                    Phone
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#6D7870]" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01711-XXXXXX"
                      className="w-full pl-8 pr-2 py-2 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6D7870]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full pl-10 pr-4 py-2 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#9AA49C]">
                    Password (min 6 characters)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                    className="text-[11px] text-[#45B58A] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {showRegisterPassword ? (
                      <>
                        <EyeOff className="w-3 h-3" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" /> Show
                      </>
                    )}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6D7870]" />
                  <input
                    type={showRegisterPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-10 pr-10 py-2 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-1 py-2.5 px-4 bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#0D120F]/30 border-t-[#0D120F] rounded-full animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  "Create Account"
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Desktop Sliding Editorial Panel */}
        <div
          className={`hidden md:flex absolute top-0 bottom-0 left-0 w-1/2 z-20 transition-transform duration-300 ease-out ${
            isLoginTab ? "translate-x-full" : "translate-x-0"
          }`}
        >
          <div className="w-full h-full p-8 flex flex-col justify-between text-[#F3F4EF] bg-[#101311] border-x border-[#252E27]">
            <div className={`flex items-center justify-between ${isLoginTab ? "pr-8" : ""}`}>
              <span className="text-xs font-medium text-[#45B58A]">
                Sylhet Lost &amp; Found Network
              </span>
              <span className="flex items-center gap-1.5 text-xs text-[#9AA49C]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#45B58A]" />
                Verified Portal
              </span>
            </div>

            <div className="my-auto space-y-5">
              <div className="w-12 h-12 rounded-xl bg-[#161B18] border border-[#252E27] flex items-center justify-center text-[#45B58A]">
                <ShieldCheck className="w-6 h-6" />
              </div>

              <div className="space-y-2">
                {isLoginTab ? (
                  <>
                    <h4 className="font-display text-2xl font-semibold text-[#F3F4EF] tracking-tight">
                      New to Find<span className="text-[#45B58A]">It</span>?
                    </h4>
                    <p className="text-sm text-[#9AA49C] leading-relaxed">
                      Create an account to report lost belongings, register found items, and verify ownership safely at Sylhet pickup desks.
                    </p>
                  </>
                ) : (
                  <>
                    <h4 className="font-display text-2xl font-semibold text-[#F3F4EF] tracking-tight">
                      Already Registered?
                    </h4>
                    <p className="text-sm text-[#9AA49C] leading-relaxed">
                      Sign in to track your submitted reports, review automated match candidates, and download your pickup slip.
                    </p>
                  </>
                )}
              </div>

              <div className="pt-4 border-t border-[#252E27] space-y-2.5 text-xs text-[#9AA49C]">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[#45B58A] tabular-nums">01.</span>
                  <span>Multimodal photo &amp; text matching across Sylhet hubs</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[#45B58A] tabular-nums">02.</span>
                  <span>Private ownership verification before desk release</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[#45B58A] tabular-nums">03.</span>
                  <span>QR-verified pickup slips for in-person handover</span>
                </div>
              </div>
            </div>

            <div className="pt-4 space-y-3">
              {isLoginTab ? (
                <button
                  type="button"
                  onClick={() => handleTabChange("register")}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#161B18] hover:bg-[#1C231E] border border-[#252E27] hover:border-[#38473C] text-[#F3F4EF] font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Create an Account</span>
                  <ArrowRight className="w-4 h-4 text-[#45B58A]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleTabChange("login")}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#161B18] hover:bg-[#1C231E] border border-[#252E27] hover:border-[#38473C] text-[#F3F4EF] font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-[#45B58A]" />
                  <span>Sign In to Your Account</span>
                </button>
              )}

              <div className="flex items-center justify-between text-[11px] text-[#6D7870] pt-2 border-t border-[#252E27]">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#45B58A]" /> Private &amp; Encrypted
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#45B58A]" /> Sylhet Metropolitan Area
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
