import type { Metadata } from "next";
import LandingPageRoot from "@/components/landing/LandingPage";
import {
  OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  TWITTER_IMAGE,
} from "@/lib/seo";

const PAGE_TITLE = "BookShelf — Track and discover books";
const PAGE_DESCRIPTION =
  "Track what you read, rate and review books, and follow friends' reading on BookShelf.";

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [TWITTER_IMAGE],
  },
};

export default function Page() {
  return <LandingPageRoot />;
}
