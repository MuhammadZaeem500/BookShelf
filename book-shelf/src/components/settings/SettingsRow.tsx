"use client";

import React from "react";
import { SettingsRowProps } from "@/src/types";

export default function SettingsRow({
  title,
  subtitle,
  children,
  isLast = false,
}: SettingsRowProps) {
  return (
    <div
      className={`flex flex-col items-stretch justify-between gap-2 py-1.5 sm:flex-row sm:items-center sm:gap-4 ${
        !isLast ? "pb-4 border-b border-line" : ""
      }`}
    >
      <div className="space-y-0.5 min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-ink leading-snug tracking-tight">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs font-normal text-ink-soft leading-relaxed truncate">
            {subtitle}
          </p>
        )}
      </div>
      <div className="flex w-full shrink-0 items-center justify-start sm:w-auto sm:justify-end">{children}</div>
    </div>
  );
}
