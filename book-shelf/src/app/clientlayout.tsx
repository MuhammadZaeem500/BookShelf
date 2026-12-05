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
  const pathname = usePathname();

  const isAuthPage =
    pathname?.includes("/signup") ||
    pathname?.includes("/sign-in") ||
    pathname?.includes("/sign-up") ||
    pathname?.includes("/forgot-password") ||
    pathname?.includes("/reset-password") ||
    pathname?.includes("/verify-email") ||
    pathname?.includes("/change-password");

  return (
    <AuthProvider>
      <div
        className="relative isolate flex min-h-dvh min-w-0 flex-col overflow-x-clip border-r border-shell-border bg-canvas font-sans text-ink antialiased transition-colors duration-200"
      >
        <SunsetScrollEffect />
        {!isAuthPage && <Navbar />}

        <div className="relative z-10 mx-auto flex min-h-0 w-full min-w-0 max-w-8xl flex-1 xl:min-h-[calc(100dvh-65px)]">
          {!isAuthPage && <Sidebar />}

          <main className="min-w-0 flex-1 border-l border-shell-border pb-24 lg:pb-0">
            {isAuthPage ? children : <ProtectedRoute>{children}</ProtectedRoute>}
          </main>

          {!isAuthPage && (
            <div className="hidden min-h-full min-w-0 self-stretch border-l border-shell-border bg-transparent transition-colors xl:block">
              <RightSidebar />
            </div>
          )}
        </div>
      </div>
    </AuthProvider>
  );
}
