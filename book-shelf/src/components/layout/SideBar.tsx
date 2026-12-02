"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/src/app/context/AuthContext";
import { isNavActive, navItems } from "@/src/components/layout/navItems";

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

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
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-line bg-surface/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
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
              className={`relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-start gap-0.5 rounded-xl px-0.5 pb-1.5 pt-2.5 transition-colors ${
                isActive ? "text-accent" : "text-muted hover:text-ink"
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />
              )}
              <Icon className="h-5 w-5 shrink-0" />
              <span
                className={`whitespace-nowrap text-xs font-medium ${
                  isActive ? "block" : "hidden min-[540px]:block"
                }`}
              >
                {item.shortLabel}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop Left Sidebar */}
      <aside className="sticky top-16.25 left-0 bottom-0 z-30 hidden h-[calc(100dvh-65px)] w-64 shrink-0 flex-col justify-between border-r border-line bg-canvas transition-colors lg:flex">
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
                  className={`flex min-h-11 items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-subtle text-accent"
                      : "text-ink-soft hover:bg-subtle hover:text-ink"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Icon
                      className={`h-5 w-5 ${
                        isActive ? "text-accent" : "text-muted"
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Card */}
        <div className="space-y-3 border-t border-line p-4">
          <div className="flex items-center gap-3 px-2 pt-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white shadow-sm">
              {initials}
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