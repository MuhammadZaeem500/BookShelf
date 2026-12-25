"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { X } from "lucide-react";

type ToastTone = "success" | "error" | "info";

export interface ToastOptions {
  description?: string;
  action?: { label: string; href: string };
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastApi {
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
}

const noop = () => {};
const ToastContext = createContext<ToastApi>({
  success: noop,
  error: noop,
  info: noop,
});

export const useToast = () => useContext(ToastContext);

const MAX_VISIBLE = 3;

const TONES = {
  success: { glyph: "✓", badge: "bg-done-soft text-done", role: "status" },
  error: { glyph: "!", badge: "bg-danger-soft text-danger", role: "alert" },
  info: { glyph: "i", badge: "bg-reading-soft text-reading", role: "status" },
} as const;

function ToastCard({
  toast,
  onClose,
}: {
  toast: ToastItem;
  onClose: (id: number) => void;
}) {
  const [paused, setPaused] = useState(false);
  const { id, tone, message, description, action } = toast;
  const duration = toast.duration ?? (tone === "error" ? 6000 : 4000);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(timer);
  }, [paused, id, duration, onClose]);

  const look = TONES[tone];

  return (
    <div
      role={look.role}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="liquid-glass toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-lg"
    >
      <span
        aria-hidden="true"
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${look.badge}`}
      >
        {look.glyph}
      </span>

      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="break-words text-sm font-semibold text-ink">{message}</p>
        {description && (
          <p className="break-words text-sm text-ink-soft">{description}</p>
        )}
        {action && (
          <Link
            href={action.href}
            onClick={() => onClose(id)}
            className="mt-1 inline-block text-sm font-semibold text-accent hover:underline"
          >
            {action.label} →
          </Link>
        )}
      </div>

      <button
        type="button"
        onClick={() => onClose(id)}
        aria-label="Dismiss notification"
        className="btn btn-ghost -mr-1 -mt-1 h-9 min-h-9 w-9 min-w-9 shrink-0 p-0"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const close = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (tone: ToastTone, message: string, options?: ToastOptions) => {
      const id = ++nextId.current;
      setToasts((prev) => {
        const rest = prev.filter(
          (t) =>
            !(
              t.tone === tone &&
              t.message === message &&
              t.description === options?.description
            ),
        );
        return [
          ...rest.slice(-(MAX_VISIBLE - 1)),
          { id, tone, message, ...options },
        ];
      });
    },
    [],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (message, options) => push("success", message, options),
      error: (message, options) => push("error", message, options),
      info: (message, options) => push("info", message, options),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[120] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:px-6">
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onClose={close} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
