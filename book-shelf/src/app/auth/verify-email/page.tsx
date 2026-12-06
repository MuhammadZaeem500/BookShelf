"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { fetchApi } from "@/lib/api";

function VerifyForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const rawEmail = searchParams.get("email") || "";
  const [email, setEmail] = useState(
    rawEmail ? decodeURIComponent(rawEmail).trim().toLowerCase() : "",
  );
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message: string;
  }>({ type: "idle", message: "" });

  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: "loading", message: "" });

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();

    if (!cleanEmail) {
      setStatus({ type: "error", message: "Please enter your email address." });
      return;
    }

    if (cleanCode.length !== 6) {
      setStatus({
        type: "error",
        message: "Please enter a valid 6-digit verification code.",
      });
      return;
    }

    try {
      const data = await fetchApi<{ access_token?: string; message?: string }>(
        "/auth/verify-email",
        {
          method: "POST",
          body: JSON.stringify({ email: cleanEmail, code: cleanCode }),
        },
      );

      if (data?.access_token) {
        localStorage.setItem("access_token", data.access_token);
      }

      setStatus({
        type: "success",
        message: "Email verified successfully! Redirecting...",
      });
      setTimeout(() => {
        router.push(
          `/auth/sign-in?email=${encodeURIComponent(cleanEmail)}&verified=true`,
        );
      }, 1500);
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Something went wrong. Please try again.";
      setStatus({
        type: "error",
        message,
      });
    }
  };

  const handleResendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setStatus({
        type: "error",
        message: "Please enter your email to resend the code.",
      });
      return;
    }

    setResending(true);
    setStatus({ type: "idle", message: "" });

    try {
      await fetchApi("/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ email: cleanEmail }),
      });

      setStatus({
        type: "success",
        message: "A new verification code has been sent to your email.",
      });
      setCooldown(60);
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Failed to resend code.";
      setStatus({
        type: "error",
        message,
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4 py-6">
      <div className="w-full max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-canvas p-5 shadow-sm sm:max-w-md sm:p-8">
        <h1 className="text-xl font-bold text-ink text-center">
          Verify Email
        </h1>
        <p className="text-xs text-muted text-center mt-1">
          Enter the 6-digit code sent to your email
        </p>

        {status.message && (
          <div
            aria-live="polite"
            className={`p-3 border text-xs rounded-xl mt-4 text-center font-medium ${
              status.type === "error"
                ? "bg-danger-soft text-danger border-danger/30"
                : "bg-green-50 text-green-700 border-green-200"
            }`}
          >
            {status.message}
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email-input"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Email Address
            </label>
            <input
              id="email-input"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="code-input"
              className="block text-xs font-semibold text-ink mb-1"
            >
              Verification Code
            </label>
            <input
              id="code-input"
              name="code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              maxLength={6}
              required
              className="w-full text-center tracking-[0.5em] text-xl font-bold px-3.5 py-2.5 rounded-xl border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
          </div>

          <button
            type="submit"
            disabled={status.type === "loading" || code.length !== 6 || !email}
            className="w-full py-2.5 rounded-xl text-xs font-semibold text-on-accent bg-accent hover:bg-accent disabled:opacity-50 transition-colors"
          >
            {status.type === "loading" ? "Verifying..." : "Verify Account"}
          </button>
        </form>

        <div className="text-center mt-6 space-y-2">
          <div>
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={cooldown > 0 || resending || !email}
              className="text-xs font-semibold text-accent hover:underline disabled:opacity-50 disabled:no-underline"
            >
              {resending
                ? "Resending..."
                : cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : "Didn't receive a code? Resend Code"}
            </button>
          </div>

          <div>
            <Link
              href="/auth/sign-up"
              className="text-xs text-muted hover:text-ink transition-colors"
            >
              Back to Sign Up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-muted">
          Loading...
        </div>
      }
    >
      <VerifyForm />
    </Suspense>
  );
}
