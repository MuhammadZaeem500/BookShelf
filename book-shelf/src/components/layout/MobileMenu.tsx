"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookMarked, Settings, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
// UNUSED: the slide-in menu was replaced by the bottom bar. Safe to delete this
// file (rm src/components/layout/MobileMenu.tsx).
import { isNavActive, navItems } from "@/components/layout/navItems";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

// Slide-in menu for screens below 1024px, where the left sidebar is hidden.
// It lists every page, including the ones that don't fit in the bottom bar.
export default function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);

  // The parent may pass a new function every render; keep the latest in a ref
  // so the effects below don't restart (and steal focus) each time.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => setMounted(true), []);

  // Opening a page closes the menu
  useEffect(() => {
    onCloseRef.current();
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;

    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind doesn't scroll
    closeRef.current?.focus();

    // The menu is for small screens; if the window grows, close it
    const wide = window.matchMedia("(min-width: 1024px)");
    const onResize = () => {
      if (wide.matches) onCloseRef.current();
    };
    wide.addEventListener("change", onResize);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      // Keep Tab inside the menu while it is open
      if (e.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onResize);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [isOpen]);

  if (!mounted || !isOpen) return null;

  const displayName = user?.name || user?.email?.split("@")[0] || "Book Reader";
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  return createPortal(
    <div
      role="presentation"
      className="sheet-backdrop fixed inset-0 z-[100] bg-scrim/40 backdrop-blur-xs lg:hidden"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="liquid-glass drawer-in flex h-full w-[85vw] max-w-xs flex-col border-r border-shell-border pb-[env(safe-area-inset-bottom)] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <span className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-on-accent shadow-sm">
              <BookMarked className="h-5 w-5" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight text-ink">
              BookShelf
            </span>
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="btn btn-ghost"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="All pages" className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 items-center gap-3.5 rounded-xl px-4 text-base font-medium transition-colors ${
                  active
                    ? "bg-subtle text-accent"
                    : "text-ink-soft hover:bg-subtle hover:text-ink"
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${active ? "text-accent" : "text-muted"}`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-line p-3">
          <Link
            href="/settings"
            onClick={onClose}
            className="flex min-h-12 items-center gap-3.5 rounded-xl px-4 text-base font-medium text-ink-soft transition-colors hover:bg-subtle hover:text-ink"
          >
            <Settings className="h-5 w-5 shrink-0 text-muted" />
            Settings
          </Link>
          <div className="flex items-center gap-3 px-4 py-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-on-accent">
              {initials}
            </span>
            <span className="min-w-0 truncate text-sm font-semibold text-ink">
              {displayName}
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
