import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset the password for your BookShelf account.",
  alternates: { canonical: "/auth/forgot-password" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
