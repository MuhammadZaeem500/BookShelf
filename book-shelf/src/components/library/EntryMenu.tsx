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
        className="p-2 rounded-full text-[#736B63] hover:bg-[#EFE8DF] hover:text-[#1A1817] transition-colors cursor-pointer"
      >
        <EllipsisVertical className="w-5 h-5" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 z-20 w-44 py-1.5 bg-white border border-[#E8E0D5] rounded-2xl shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#1A1817] hover:bg-[#FAF7F2] cursor-pointer"
          >
            <Pencil className="w-4 h-4 text-[#736B63]" />
            Edit review
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete entry
          </button>
        </div>
      )}
    </div>
  );
}
