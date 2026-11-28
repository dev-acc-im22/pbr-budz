import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Check, Loader2, ArrowLeft, Sparkles } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

interface LoginScreenProps {
  initialMode?: "signup" | "signin";
}

const LoginScreen = ({ initialMode }: LoginScreenProps) => {
  const { login, setMockMode, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // If the user is already authenticated, send them straight to the main pillar page
  useEffect(() => {
    if (isAuthenticated && (
      location.pathname === "/login" ||
      location.pathname === "/signin" ||
      location.pathname === "/sign-in" ||
      location.pathname === "/signup" ||
      location.pathname === "/create-account"
    )) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, location.pathname, navigate]);

  // Determine mode from prop, query parameter or pathname
  const [mode, setMode] = useState<"signup" | "signin">(() => {
    if (initialMode) return initialMode;
    const searchParams = new URLSearchParams(location.search);
    const modeParam = searchParams.get("mode");
    if (modeParam === "signin" || modeParam === "login") return "signin";
    if (location.pathname === "/create-account" || location.pathname === "/signup") return "signup";
    return "signup"; // Match the reference screenshot by default
  });

  const [email, setEmail] = useState("");
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [verificationCode, setVerificationCode] = useState(["", "", "", "", "", ""]);
  const [isVerifying, setIsVerifying] = useState(false);

  // Sync mode if query or pathname changes
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const modeParam = searchParams.get("mode");
    if (modeParam === "signin") setMode("signin");
    else if (modeParam === "signup") setMode("signup");
  }, [location.search]);

  // Handle 1-Click Google Sign up / Sign in
  const handleGoogleLogin = () => {
    setIsLoadingGoogle(true);
    setTimeout(() => {
      login({
        email: "alex.creator@gmail.com",
        name: "Alex Creator",
        provider: "google",
      });
      setIsLoadingGoogle(false);
      navigate("/");
    }, 450);
  };

  // Handle Email code submission
  const handleSendCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email || !email.includes("@")) return;

    setIsSendingCode(true);
    setTimeout(() => {
      setIsSendingCode(false);
      setCodeSent(true);
      // Auto-populate first demo code for effortless 1-click test if desired
      setVerificationCode(["4", "8", "2", "9", "1", "6"]);
    }, 400);
  };

  // Handle Code Verification
  const handleVerifyCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsVerifying(true);
    setTimeout(() => {
      login({
        email: email.trim(),
        name: email.split("@")[0] || "Creator",
        provider: "email",
      });
      setIsVerifying(false);
      navigate("/");
    }, 400);
  };

  const handleGhostMode = () => {
    setMockMode(true);
    navigate("/");
  };

  const isEmailValid = email.trim().length > 3 && email.includes("@");

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center bg-[#fbfcfd] dark:bg-[#0c0f17] px-4 py-12 sm:py-16">
      {/* Header section */}
      <div className="text-center max-w-lg mb-8 sm:mb-9 animate-in fade-in slide-in-from-top-3 duration-300">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100 mb-2">
          {mode === "signup" ? "Get started in seconds" : "Sign-in in seconds"}
        </h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-normal">
          {mode === "signup"
            ? "Avail up to a 7-day free trial and start scheduling weeks of content in minutes."
            : "Welcome back! Continue scheduling and growing your channels."}
        </p>
      </div>

      {/* Main Reference Card */}
      <div className="w-full max-w-[460px] bg-white dark:bg-[#131823] border border-[#a7f3d0]/80 dark:border-emerald-800/40 rounded-2xl shadow-sm p-7 sm:p-9 relative z-10 transition-all">
        {mode === "signup" && !codeSent && (
          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 px-3.5 py-2.5 text-left">
            <Sparkles className="w-4 h-4 text-[#5A54F9] dark:text-indigo-400 shrink-0" />
            <p className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-snug">
              You can avail <span className="font-semibold text-[#5A54F9] dark:text-indigo-300">up to a 7-day free trial</span> with full access to every platform studio.
            </p>
          </div>
        )}
        {!codeSent ? (
          <>
            {/* 1-Click Sign-up with Google Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoadingGoogle}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-sm transition-all shadow-xs hover:border-slate-300 dark:hover:border-slate-600 active:scale-[0.99] disabled:opacity-60"
            >
              {isLoadingGoogle ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
              )}
              <span>{mode === "signup" ? "Sign-up with Google" : "Sign-in with Google"}</span>
            </button>

            {/* "or" Divider */}
            <div className="relative my-6 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200/80 dark:border-slate-800" />
              </div>
              <span className="relative px-3 bg-white dark:bg-[#131823] text-xs text-slate-400 font-normal">
                or
              </span>
            </div>

            {/* Email form */}
            <form onSubmit={handleSendCode} className="space-y-4">
              <div>
                <label
                  htmlFor="user-email"
                  className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-2"
                >
                  {mode === "signup" ? "Sign-up with email" : "Sign-in with email"}
                </label>
                <input
                  id="user-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full px-4 py-2.5 sm:py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all"
                  required
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!isEmailValid || isSendingCode}
                className={`w-full py-3 rounded-xl font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2 ${
                  isEmailValid
                    ? "bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-xs active:scale-[0.99]"
                    : "bg-[#e2e8f0] text-[#94a3b8] dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed"
                }`}
              >
                {isSendingCode ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending code...</span>
                  </>
                ) : (
                  <span>Send login code</span>
                )}
              </button>
            </form>
          </>
        ) : (
          /* 6-Digit Code Verification Screen */
          <div className="space-y-5 animate-in fade-in duration-200">
            <button
              onClick={() => setCodeSent(false)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to email</span>
            </button>

            <div>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                Enter your login code
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                We sent a 6-digit verification code to{" "}
                <strong className="text-slate-700 dark:text-slate-200">{email}</strong>
              </p>
            </div>

            <div className="flex justify-between gap-2">
              {verificationCode.map((digit, idx) => (
                <input
                  key={idx}
                  id={`code-${idx}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => {
                    const val = e.target.value;
                    const next = [...verificationCode];
                    next[idx] = val;
                    setVerificationCode(next);
                    if (val && idx < 5) {
                      const nextInput = document.getElementById(`code-${idx + 1}`);
                      nextInput?.focus();
                    }
                  }}
                  className="w-11 h-12 text-center text-lg font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 outline-none"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleVerifyCode}
              disabled={isVerifying}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-medium text-sm transition-all shadow-xs flex items-center justify-center gap-2"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Verify & Enter Workspace</span>
              )}
            </button>
          </div>
        )}

        {/* Cloudflare Turnstile Verified Badge (1:1 Reference Match) */}
        <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-3.5 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Success!
            </span>
          </div>

          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1">
              <svg className="w-5 h-3.5" viewBox="0 0 100 60" fill="none">
                <path
                  d="M74.8 28.5c-.8-7.8-7.4-13.8-15.5-13.8-5.3 0-10 2.6-12.8 6.7-1.7-.8-3.6-1.3-5.6-1.3-6.4 0-11.7 4.9-12.2 11.2C23.6 32 20 36.3 20 41.5c0 6.4 5.2 11.5 11.5 11.5h43.7c6 0 10.8-4.8 10.8-10.8 0-5.7-4.4-10.4-10.1-10.7l-1.1-3z"
                  fill="#F38020"
                />
                <path
                  d="M67.3 28.5c-.8-7.8-7.4-13.8-15.5-13.8-5.3 0-10 2.6-12.8 6.7-1.7-.8-3.6-1.3-5.6-1.3-6.4 0-11.7 4.9-12.2 11.2C16.1 32 12.5 36.3 12.5 41.5c0 6.4 5.2 11.5 11.5 11.5h43.7c6 0 10.8-4.8 10.8-10.8 0-5.7-4.4-10.4-10.1-10.7l-1.1-3z"
                  fill="#FAAD3F"
                />
              </svg>
              <span className="text-[11px] font-bold tracking-tight text-slate-800 dark:text-slate-200">
                CLOUDFLARE
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[9px] text-slate-400 dark:text-slate-500">
              <span className="hover:underline cursor-pointer">Privacy</span>
              <span>•</span>
              <span className="hover:underline cursor-pointer">Help</span>
            </div>
          </div>
        </div>

        {/* Footer switch link matching reference screenshot */}
        <div className="mt-6 text-center text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          {mode === "signup" ? (
            <p>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setCodeSent(false);
                }}
                className="text-[#10b981] dark:text-[#34d399] font-medium hover:underline focus:outline-none"
              >
                Sign in here
              </button>
            </p>
          ) : (
            <p>
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setCodeSent(false);
                }}
                className="text-[#10b981] dark:text-[#34d399] font-medium hover:underline focus:outline-none"
              >
                Sign up here
              </button>
            </p>
          )}
        </div>
      </div>

      {/* Discrete instant test option */}
      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={handleGhostMode}
          className="text-xs text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors underline underline-offset-4"
        >
          Instant Demo Bypass (Ghost Mode)
        </button>
      </div>
    </div>
  );
};

export default LoginScreen;
