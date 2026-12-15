import { Lock } from "lucide-react";

// Marks a profile whose follows need the owner's approval
export function PrivateTag() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
      <Lock className="w-3 h-3" aria-hidden="true" />
      Private
    </span>
  );
}
