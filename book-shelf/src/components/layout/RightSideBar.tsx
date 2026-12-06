"use client";

import { usePathname } from "next/navigation";
import HomePageRightSidebar from "@/components/home/HomePageSideBar";
import SearchRightSidebar from "@/components/search/SearchRightSidebar";
import LibraryRightSidebar from "@/components/library/LibraryRightSidebar";
import ActivityRightSidebar from "@/components/activity/ActivityRightSidebar";
import ProfileRightSidebar from "@/components/profile/ProfileRightSidebar";

export default function RightSidebar() {
  const pathname = usePathname();

  if (pathname === "/profile/edit") {
    return null;
  }

  return (
    <aside className="h-full min-h-full bg-transparent text-ink transition-colors">
      {pathname === "/home" && <HomePageRightSidebar />}
      {pathname.startsWith("/search") && <SearchRightSidebar />}
      {pathname.startsWith("/library") && <LibraryRightSidebar />}
      {pathname.startsWith("/activity") && <ActivityRightSidebar />}
      {pathname.startsWith("/profile") && <ProfileRightSidebar />}
    </aside>
  );
}
