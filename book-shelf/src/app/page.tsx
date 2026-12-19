import type { Metadata } from "next";
import LandingPageRoot from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: { absolute: "Track and discover books · Book Shelf" },
  description: "Track what you read, rate and review books, and follow friends' reading on Book Shelf.",
  alternates: { canonical: "/" },
};

export default function Page() {
  return <LandingPageRoot />;
}
