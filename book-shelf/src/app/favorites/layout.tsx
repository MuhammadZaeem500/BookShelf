import type { Metadata } from "next";

// Signed-in pages: not for search engines, and no canonical URL
export const metadata: Metadata = {
  title: "Favorite books",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
