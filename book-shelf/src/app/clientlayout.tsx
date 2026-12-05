"use client";

import { usePathname } from "next/navigation";
import Sidebar from "@/src/components/layout/SideBar";
import Navbar from "@/src/components/layout/Navbar";
import RightSidebar from "@/src/components/layout/RightSideBar";
import SunsetScrollEffect from "@/src/components/layout/SunsetScrollEffect";
import { AuthProvider } from "@/src/app/context/AuthContext";
import ProtectedRoute from "@/src/components/auth/ProtectedRoute";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <ClientLayoutShell>{children}</ClientLayoutShell>
    </AuthProvider>
  );
}

function ClientLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isAuthPage =
    pathname?.includes("/signup") ||
    pathname?.includes("/sign-in") ||
    pathname?.includes("/sign-up") ||
    pathname?.includes("/forgot-password") ||
    pathname?.includes("/reset-password") ||
    pathname?.includes("/verify-email") ||
    pathname?.includes("/change-password");
  const isPublicLanding = pathname === "/";
  const knownRoutes = [
    "/home",
    "/homepage",
    "/search",
    "/library",
    "/activity",
    "/profile",
    "/settings",
    "/favorites",
    "/want-to-read",
    "/recommended-for-you",
    "/notifications",
    "/auth/",
  ];
  // Match route segments, not arbitrary prefixes: /searches is a 404,
  // while /search/results remains part of the search route.
  const isKnownRoute = knownRoutes.some(
    (route) => pathname === route || pathname?.startsWith(`${route}/`),
  );
  const isNotFoundRoute =
    Boolean(pathname) && !isPublicLanding && !isAuthPage && !isKnownRoute;
  const isCleanPage = isPublicLanding || isNotFoundRoute;

  return (
    <div className="relative isolate flex min-h-dvh min-w-0 flex-col overflow-x-clip border-r border-shell-border bg-transparent font-sans text-ink antialiased transition-colors duration-200">
      <SunsetScrollEffect />
      {!isAuthPage && !isCleanPage && <Navbar />}

      <div className={`relative z-10 mx-auto flex min-h-0 w-full min-w-0 flex-1 ${isCleanPage ? "" : "max-w-8xl xl:min-h-[calc(100dvh-65px)]"}`}>
        {!isAuthPage && !isCleanPage && <Sidebar />}

        <main className={`min-w-0 flex-1 ${isCleanPage || isAuthPage ? "" : "border-l border-shell-border pb-24 lg:pb-0"}`}>
          {isAuthPage || isCleanPage ? children : <ProtectedRoute>{children}</ProtectedRoute>}
        </main>

        {!isAuthPage && !isCleanPage && (
          <div className="hidden min-h-full min-w-0 self-stretch border-l border-shell-border bg-transparent transition-colors xl:block">
            <RightSidebar />
          </div>
        )}
      </div>
    </div>
  );
}
