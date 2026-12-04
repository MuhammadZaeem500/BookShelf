"use client";

import { SettingsSectionProps } from "@/src/types";

export default function SettingsSection({
  title,
  children,
  isDanger = false,
}: SettingsSectionProps) {
  return (
    <div className="space-y-2.5">
      <h2
        className={`text-[13px]   tracking-wider uppercase px-0.5 ${
          isDanger ? "text-danger" : "text-accent"
        }`}
      >
        {title}
      </h2>
      <div
        className={`border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 ${
          isDanger
            ? "bg-danger-soft border-danger/30"
            : "bg-subtle border-line"
        }`}
      >
        {children}
      </div>
    </div>
  );
}