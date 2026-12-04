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
        className="relative isolate flex min-h-dvh flex-col overflow-x-clip bg-canvas font-sans text-ink antialiased transition-colors duration-200"
      >
        {!isAuthPage && <SunsetScrollEffect />}
        {!isAuthPage && <Navbar />}

        <div className="relative z-10 mx-auto flex w-full max-w-8xl flex-1">
          {!isAuthPage && <Sidebar />}

          <main className="min-w-0 flex-1 border-l border-line pb-24 lg:pb-0">
            {isAuthPage ? children : <ProtectedRoute>{children}</ProtectedRoute>}
          </main>

          {!isAuthPage && (
            <div className="bg-canvas transition-colors">
              <RightSidebar />
            </div>
          )}
        </div>
      </div>
    </AuthProvider>
  );
}
