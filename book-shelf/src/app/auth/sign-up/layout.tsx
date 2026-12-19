import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free Book Shelf account to track and review your reading.",
  alternates: { canonical: "/auth/sign-up" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
