import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Verify your email address to finish setting up Book Shelf.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
