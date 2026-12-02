"use client";

import React from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { AccordionItemProps } from "@/src/types";

export default function AccordionItem({
  label,
  icon: Icon,
  isActive,
  onToggle,
  children,
}: AccordionItemProps) {
  return (
    <div className="transition-all duration-200">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isActive}
        className={`flex min-h-12 w-full cursor-pointer items-center justify-between p-4 text-left transition-colors ${
          isActive ? "bg-subtle" : "hover:bg-subtle/60"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Icon
            className={`h-5 w-5 shrink-0 ${
              isActive ? "text-accent" : "text-ink-soft"
            }`}
          />
          <span className="truncate text-sm font-semibold text-ink sm:text-base">
            {label}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {isActive ? (
            <ChevronUp className="h-4 w-4 text-accent" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted" />
          )}
        </div>
      </button>

      {isActive && children}
    </div>
  );
}