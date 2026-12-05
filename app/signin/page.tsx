"use client";

import { useState, FormEvent, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { useCart } from "@/components/cart/cart-context";
import { Loader2, AlertCircle, ShieldAlert, Crown } from "lucide-react";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshCart } = useCart();

  const callbackUrl = searchParams.get("callbackUrl");
  const urlError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email || !password) {
      setErrorMessage("Please enter both your email address and password.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await loginAction({ email, password }, callbackUrl);

      if (!result.success) {
        setErrorMessage(result.error || "Invalid email or password.");
        setIsLoading(false);
        return;
      }

      // Sync & merge any guest cart into authenticated user cart immediately
      await refreshCart();

      const userRole = result.user?.role;
      if (userRole === "ADMIN" || userRole === "SUPER_ADMIN" || userRole === "STAFF") {
        router.push("/admin/dashboard");
      } else {
        router.push(result.redirectTo || "/");
      }
      router.refresh();
    } catch (err) {
      console.error("Sign-in submission error:", err);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred. Please try again."
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-5xl bg-fiyma-cream shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-fiyma-taupe/30">
      {/* Left Column: Brand Editorial Imagery */}
      <div className="lg:col-span-6 relative bg-fiyma-plum text-fiyma-cream p-8 md:p-12 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center gap-2 z-10">
          <Crown className="h-5 w-5 stroke-[1.75] text-fiyma-cream" aria-hidden="true" />
          <span className="font-serif tracking-widest text-lg font-bold text-fiyma-cream">
            FIYMA
          </span>
        </div>

        {/* Editorial Background Image */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/rust1.png"
            alt="Fiyma Editorial"
            fill
            className="object-cover opacity-40 mix-blend-overlay"
            priority
          />
        </div>

        {/* Brand Caption */}
        <div className="relative z-10 mt-32 md:mt-48">
          <h1 className="font-serif text-3xl md:text-5xl font-normal leading-tight mb-4 text-fiyma-cream">
            More than fashion.
            <br />
            It&apos;s a lifestyle.
          </h1>
          <p className="text-fiyma-cream/80 text-xs md:text-sm leading-relaxed max-w-sm">
            Sign in to your account to enjoy a seamless shopping experience, track custom tailoring, and access bespoke concierge services.
          </p>
        </div>
      </div>

      {/* Right Side: Sign In Form */}
      <div className="lg:col-span-6 p-8 md:p-12 flex flex-col justify-center bg-fiyma-cream">
        <div className="flex justify-end mb-6">
          <Link
            href="/"
            className="text-xs text-fiyma-espresso/70 hover:text-fiyma-berry transition-colors font-medium"
          >
            ← Back to Home
          </Link>
        </div>

        <div className="mb-6">
          <h2 className="font-serif text-3xl text-fiyma-espresso mb-2">Welcome Back</h2>
          <p className="text-xs text-fiyma-espresso/70 leading-relaxed">
            Sign in to access your account, order history, and measurements.
          </p>
        </div>

        {/* Guarding Notification for Administrative Redirects */}
        {urlError === "unauthorized" && !errorMessage && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded flex items-start gap-2 shadow-xs">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Authentication Required</p>
              <p className="text-[11px] text-amber-800/90 mt-0.5">
                Please sign in with authorized Staff, Admin, or Super Admin credentials to access the management portal.
              </p>
            </div>
          </div>
        )}

        {/* Guarding Notification for Forbidden Customer Access */}
        {urlError === "forbidden" && !errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded flex items-start gap-2 shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Access Restricted</p>
              <p className="text-[11px] text-rose-700/90 mt-0.5">
                Your current account is registered as Customer and does not have administrative access.
              </p>
            </div>
          </div>
        )}

        {/* Submission Error Banner */}
        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded flex items-center gap-2 shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-fiyma-espresso/50">
                👤
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs pl-9 pr-4 py-3 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded-none"
              />
            </div>
          </div>

          <div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-fiyma-espresso/50">
                🔒
              </span>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs pl-9 pr-10 py-3 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-fiyma-espresso/60 hover:text-fiyma-berry cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                👁️
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs py-1">
            <label className="flex items-center gap-2 cursor-pointer text-fiyma-espresso/80">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-fiyma-taupe text-fiyma-berry focus:ring-fiyma-berry"
              />
              <span>Remember me</span>
            </label>
            <Link href="#" className="text-fiyma-espresso/80 hover:text-fiyma-berry">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider py-3.5 transition-all shadow-md font-medium flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              "Sign In →"
            )}
          </button>
        </form>

        <div className="relative flex py-6 items-center">
          <div className="flex-grow border-t border-fiyma-taupe/30"></div>
          <span className="flex-shrink mx-4 text-[11px] text-fiyma-espresso/50 uppercase tracking-wider">
            or
          </span>
          <div className="flex-grow border-t border-fiyma-taupe/30"></div>
        </div>

        <div className="text-center text-xs text-fiyma-espresso/70">
          Don&apos;t have an account yet?{" "}
          <Link href="/signup" className="text-fiyma-berry font-semibold hover:underline">
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-fiyma-cream text-fiyma-espresso flex items-center justify-center p-4 md:p-8">
      <Suspense
        fallback={
          <div className="p-8 text-xs text-fiyma-espresso/60 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-fiyma-berry" />
            Loading sign in portal...
          </div>
        }
      >
        <SignInForm />
      </Suspense>
    </div>
  );
}
