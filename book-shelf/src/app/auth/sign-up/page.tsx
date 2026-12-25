"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, BookOpen } from "lucide-react";
import { fetchApi } from "@/lib/api";
import TermsModal from "@/components/auth/TermsModal";
import PrivacyPolicyModal from "@/components/auth/PrivacyPolicyModal";

export default function SignUpPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [legalModal, setLegalModal] = useState<"terms" | "privacy" | null>(null);
  const router = useRouter();

  const [formData, setFormData] = useState({
    displayName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeToTerms: false,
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

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await fetchApi<{
        access_token: string;
        user: { id: string; email: string; name?: string; username?: string };
      }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: formData.displayName,
          username: formData.username,
          email: formData.email,
          password: formData.password,
        }),
      });

      // Carry the registered address forward; the username never goes in the email field
      router.push(`/auth/verify-email?email=${encodeURIComponent(formData.email.trim().toLowerCase())}`);
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Failed to create account. Please try again.";
      setError(message);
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
            BookShelf
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Create your account
          </h1>
          <p className="text-sm text-ink-soft">
            Join thousands of readers on BookShelf.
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
              htmlFor="displayName"
              className="block text-xs font-bold text-ink"
            >
              Display name
            </label>
            <input
              type="text"
              id="displayName"
              name="displayName"
              value={formData.displayName}
              onChange={handleChange}
              placeholder="Alex Johnson"
              required
              className="w-full px-4 py-3 rounded-xl bg-canvas border border-line text-sm text-ink placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="username"
              className="block text-xs font-bold text-ink"
            >
              Username
            </label>
            <input
              type="text"
              id="username"
              name="username"
              autoComplete="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="alexj"
              required
              className="w-full px-4 py-3 rounded-xl bg-canvas border border-line text-sm text-ink placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
            />
          </div>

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
              placeholder="you@example.com"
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
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-ink-soft hover:text-ink transition-colors"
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

          <div className="space-y-1.5">
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-bold text-ink"
            >
              Confirm password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 rounded-xl bg-canvas border border-line text-sm text-ink placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all pr-11"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-ink-soft hover:text-ink transition-colors"
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <input
              type="checkbox"
              id="agreeToTerms"
              name="agreeToTerms"
              checked={formData.agreeToTerms}
              onChange={handleChange}
              required
              className="w-4 h-4 rounded border-line text-accent focus:ring-accent accent-accent cursor-pointer"
            />
            <label
              htmlFor="agreeToTerms"
              className="text-xs text-ink-soft cursor-pointer leading-tight"
            >
              I agree to the{" "}
              <button type="button" onClick={() => setLegalModal("terms")} className="text-accent font-semibold hover:underline">Terms of Service</button>{" "}
              and{" "}
              <button type="button" onClick={() => setLegalModal("privacy")} className="text-accent font-semibold hover:underline">Privacy Policy</button>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-accent hover:bg-accent active:bg-accent-hover text-on-accent font-semibold text-sm rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-xs text-ink-soft pt-2">
          Already have an account?{" "}
          <Link
            href="/auth/sign-in"
            className="text-accent font-semibold hover:underline"
          >
            Sign In
          </Link>
        </p>
        {legalModal === "terms" && <TermsModal isOpen onClose={() => setLegalModal(null)} />}
        {legalModal === "privacy" && <PrivacyPolicyModal isOpen onClose={() => setLegalModal(null)} />}
      </div>
    </div>
  );
}
