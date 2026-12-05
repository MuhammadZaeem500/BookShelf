"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { useAuth } from "@/src/app/context/AuthContext";
import { isNavActive, navItems } from "@/src/components/layout/navItems";

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  useEffect(() => {
    const syncUnreadCount = (event: Event) => {
      const count = (event as CustomEvent<number>).detail;
      if (Number.isFinite(count)) setUnreadCount(Math.max(0, count));
    };
    window.addEventListener("notifications:unread-count", syncUnreadCount);
    return () => window.removeEventListener("notifications:unread-count", syncUnreadCount);
  }, []);

  const displayName = user?.name || user?.email?.split("@")[0] || "User";
  const rawUsername =
    user?.username || displayName.toLowerCase().replace(/\s+/g, "");
  const username = rawUsername.startsWith("@") ? rawUsername : `@${rawUsername}`;
  const bookCount = user?.bookCount ?? user?._count?.books ?? 0;

  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  return (
    <>
      {/* Bottom navigation for phones and tablets: every page. Under 540px
          only the current tab shows its name, so eight tabs still fit. */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-line bg-transparent px-1 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = isNavActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-xl p-1.5 transition-colors ${
                isActive
                  ? "bg-accent/10 text-accent liquid-glass-active"
                  : "text-muted hover:text-ink"
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />
              )}
              <Icon className="h-5 w-5 shrink-0" />
              {item.href === "/notifications" && unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} unread`}
                  className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-surface"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Desktop Left Sidebar */}
      <aside className="sticky top-16.25 left-0 bottom-0 z-30 hidden h-[calc(100dvh-65px)] w-64 shrink-0 flex-col justify-between border-r border-shell-border bg-transparent transition-colors lg:flex">
        <div className="p-4 space-y-4">
          <nav className="flex flex-col gap-1.5 pt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isNavActive(pathname, item.href);

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-11 items-center justify-between rounded-xl py-2.5 text-sm font-medium transition-colors ${
                    item.href === "/recommended-for-you" ? "px-3" : "px-4"
                  } ${
                    isActive
                      ? "bg-accent/10 text-accent liquid-glass-active"
                      : "bg-transparent text-ink-soft hover:bg-current/5 hover:text-ink"
                  }`}
                >
                  <div
                    className={`flex min-w-0 items-center ${
                        item.href === "/recommended-for-you" || item.href === "/notifications"
                        ? "flex-1 gap-2"
                        : "gap-3.5"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${
                        isActive ? "text-accent" : "text-muted"
                      }`}
                    />
                    <span
                      className={
                        item.href === "/recommended-for-you" || item.href === "/notifications"
                          ? "whitespace-nowrap"
                          : undefined
                      }
                    >
                      {item.label}
                    </span>
                  </div>

                  {item.href === "/notifications" && unreadCount > 0 && (
                    <span className="mr-2 shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-semibold leading-none text-accent">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}

                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  )}
                </Link>
              );
            })}
            <Link
              href="/settings"
              aria-label="Settings"
              aria-current={pathname === "/settings" ? "page" : undefined}
              className={`hidden min-h-11 items-center gap-3.5 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors lg:flex ${
                pathname === "/settings"
                  ? "bg-accent/10 text-accent liquid-glass-active"
                  : "bg-transparent text-ink-soft hover:bg-current/5 hover:text-ink"
              }`}
            >
              <Settings
                className={`h-5 w-5 ${
                  pathname === "/settings" ? "text-accent" : "text-muted"
                }`}
              />
              <span className="whitespace-nowrap">Settings</span>
              {pathname === "/settings" && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />
              )}
            </Link>
          </nav>
        </div>

        {/* User Card */}
        <div className="space-y-3 border-t border-line p-4">
          <div className="flex items-center gap-3 px-2 pt-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-sm font-semibold text-on-accent shadow-sm">
              {user?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : initials}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-ink">
                {displayName}
              </span>
              <span className="truncate text-xs text-muted">
                {username} · {bookCount} {bookCount === 1 ? "book" : "books"}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
