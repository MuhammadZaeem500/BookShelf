import type { ElementType } from "react";
import {
  Activity,
  Bell,
  BookOpen,
  Bookmark,
  Heart,
  Home,
  Search,
  Sparkles,
  User,
} from "lucide-react";

export interface NavItem {
  label: string;
  // Short enough for a phone's bottom bar
  shortLabel: string;
  href: string;
  icon: ElementType;
}

// Every page. The left sidebar (desktop) and the bottom bar (phones and
// tablets) both read this list, so adding a page here adds it to both.
export const navItems: NavItem[] = [
  { label: "Home", shortLabel: "Home", href: "/home", icon: Home },
  { label: "Search", shortLabel: "Search", href: "/search", icon: Search },
  { label: "Library", shortLabel: "Library", href: "/library", icon: BookOpen },
  {
    label: "Want to Read",
    shortLabel: "To Read",
    href: "/want-to-read",
    icon: Bookmark,
  },
  {
    label: "Recommended for You",
    shortLabel: "For You",
    href: "/recommended-for-you",
    icon: Sparkles,
  },
  {
    label: "Favorite Books",
    shortLabel: "Favorites",
    href: "/favorites",
    icon: Heart,
  },
  {
    label: "Activity",
    shortLabel: "Activity",
    href: "/activity",
    icon: Activity,
  },
  {
    label: "Notifications",
    shortLabel: "Notifications",
    href: "/notifications",
    icon: Bell,
  },
  { label: "Profile", shortLabel: "Profile", href: "/profile", icon: User },
];

export function isNavActive(pathname: string, href: string) {
  if (href === "/notifications") return pathname === href;
  if (href === "/home") return pathname === "/home" || pathname === "/homepage";
  return pathname.startsWith(href);
}
