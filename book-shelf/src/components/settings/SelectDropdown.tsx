"use client";

import { ChevronDown } from "lucide-react";
import { SelectDropdownProps } from "@/src/types";

export default function SelectDropdown({
  value,
  options,
  onChange,
}: SelectDropdownProps) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none bg-subtle border border-line rounded-xl px-4 py-2 pr-9 text-xs font-semibold text-ink focus:outline-none cursor-pointer"
      >
        {options.map((option) => {
          const item = typeof option === "string" ? { value: option, label: option } : option;
          return (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
          );
        })}
      </select>
      <ChevronDown className="w-4 h-4 text-ink-soft absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    </div>
  );
}
