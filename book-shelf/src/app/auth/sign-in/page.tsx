"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, BookOpen } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { fetchApi } from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";

// Only a well-formed address from the query string may prefill the form.
// A plain string check (no nested quantifiers, so no regex backtracking).
function isPlausibleEmail(value: string): boolean {
  const at = value.indexOf("@");
  if (at <= 0 || at !== value.lastIndexOf("@")) return false;
  if (/\s/.test(value)) return false;
  const domain = value.slice(at + 1);
  const dot = domain.indexOf(".");
  return dot > 0 && dot < domain.length - 1;
}

function SignInForm() {
  const searchParams = useSearchParams();
  const emailParam = (searchParams.get("email") ?? "").trim().toLowerCase();
  const initialEmail = isPlausibleEmail(emailParam) ? emailParam : "";
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const [formData, setFormData] = useState({
    email: initialEmail,
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetchApi<{
        access_token: string;
        user?: { id: string; email: string; name?: string };
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      if (!res?.access_token) {
        throw new Error("Invalid response from server. Missing token.");
      }

      const userPayload = res.user || {
        id: "user",
        email: formData.email,
        name: formData.email.split("@")[0],
      };

      login(res.access_token, userPayload);
    } catch (err: unknown) {
      const msg = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Invalid email or password. Please try again.";

      if (
        msg.toLowerCase().includes("verify") ||
        msg.toLowerCase().includes("not verified")
      ) {
        router.push(
          `/auth/verify-email?email=${encodeURIComponent(formData.email)}`,
        );
        return;
      }

      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center px-4 py-6 text-ink sm:p-6 lg:p-8">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-on-accent shadow-xs">
            <BookOpen className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="font-serif font-bold text-2xl text-ink">
            Bookshelf
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Welcome back
          </h1>
          <p className="text-sm text-ink-soft">
            Sign in to continue your reading journey.
          </p>
        </div>

        {error && (
          <div className="p-3 text-xs bg-danger-soft text-danger border border-danger/30 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-bold text-ink"
            >
              Email address
            </label>
            <input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 rounded-xl bg-canvas border border-line text-sm text-ink placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-bold text-ink"
            >
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 rounded-xl bg-canvas border border-line text-sm text-ink placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft transition-colors hover:text-ink"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Link
              href="/auth/forgot-password"
              className="text-xs text-accent font-semibold hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-accent hover:bg-accent active:bg-accent-hover text-on-accent font-semibold text-sm rounded-xl transition-colors shadow-xs mt-2 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-xs text-ink-soft pt-2">
          Don&apos;t have an account?{" "}
          <Link
            href="/auth/sign-up"
            className="text-accent font-semibold hover:underline"
          >
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInForm />
    </Suspense>
  );
}
