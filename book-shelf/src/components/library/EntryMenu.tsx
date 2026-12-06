"use client";

import { useEffect, useRef, useState } from "react";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";

interface EntryMenuProps {
  onEdit: () => void;
  onDelete: () => void;
}

export default function EntryMenu({ onEdit, onDelete }: EntryMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Entry options"
        aria-haspopup="menu"
        aria-expanded={open}
        className="btn btn-ghost"
      >
        <EllipsisVertical className="h-5 w-5" />
      </button>

      {open && (
        <div
          role="menu"
          className="liquid-glass absolute right-0 top-full z-20 mt-1.5 w-max max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-surface p-1.5 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
            className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm text-ink hover:bg-subtle"
          >
            <Pencil className="h-4 w-4 text-muted" />
            Edit review
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm text-danger hover:bg-danger-soft"
          >
            <Trash2 className="h-4 w-4" />
            Delete entry
          </button>
        </div>
      )}
    </div>
  );
}
