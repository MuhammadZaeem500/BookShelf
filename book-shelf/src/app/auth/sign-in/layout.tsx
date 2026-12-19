import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Book Shelf account.",
  alternates: { canonical: "/auth/sign-in" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
