"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message: string;
  }>({ type: "idle", message: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      setStatus({
        type: "error",
        message: "Invalid or missing password reset token.",
      });
      return;
    }

    if (password !== confirmPassword) {
      setStatus({ type: "error", message: "Passwords do not match." });
      return;
    }

    if (password.length < 6) {
      setStatus({
        type: "error",
        message: "Password must be at least 6 characters long.",
      });
      return;
    }

    setStatus({ type: "loading", message: "Resetting password..." });

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

      const response = await fetch(`${apiUrl}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword: password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to reset password.");
      }

      setStatus({
        type: "success",
        message: "Password reset successfully! Redirecting to login...",
      });

      setTimeout(() => {
        router.push("/auth/sign-in");
      }, 2000);
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "An unexpected error occurred.";
      setStatus({
        type: "error",
        message,
      });
    }
  };

  if (!token) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center px-4 py-6">
        <div className="w-full max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-canvas p-5 text-center shadow-sm sm:max-w-md sm:p-8">
          <h2 className="text-xl font-bold text-ink">Invalid Link</h2>
          <p className="text-xs text-muted mt-2">
            This password reset link is missing or invalid.
          </p>
          <Link
            href="/auth/forgot-password"
            className="inline-block mt-6 px-4 py-2.5 rounded-xl text-xs font-semibold text-on-accent bg-accent hover:bg-accent transition-colors"
          >
            Request New Link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4 py-6">
      <div className="w-full max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-canvas p-5 shadow-sm sm:max-w-md sm:p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-ink">Reset Password</h1>
          <p className="text-xs text-muted mt-1">
            Enter your new password below.
          </p>
        </div>

        {status.message && (
          <div
            className={`p-3 rounded-xl text-xs font-medium mb-4 ${
              status.type === "error"
                ? "bg-danger-soft text-danger border border-danger/30"
                : status.type === "success"
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
            }`}
          >
            {status.message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-new-password" className="block text-xs font-semibold text-ink mb-1">
              New Password
            </label>
            <input id="reset-new-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-colors"
            />
          </div>

          <div>
            <label htmlFor="reset-confirm-password" className="block text-xs font-semibold text-ink mb-1">
              Confirm Password
            </label>
            <input id="reset-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={status.type === "loading"}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-on-accent bg-accent hover:bg-accent disabled:opacity-50 transition-colors mt-2"
          >
            {status.type === "loading" ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link
            href="/auth/sign-in"
            className="text-xs font-medium text-muted hover:text-ink transition-colors"
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-muted">
          Loading...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
