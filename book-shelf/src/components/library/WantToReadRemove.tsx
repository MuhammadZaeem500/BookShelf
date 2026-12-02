"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";

interface WantToReadRemoveProps {
  title: string;
  busy: boolean;
  onConfirm: () => void;
}

// A labelled "Remove" button that asks "Remove?" before taking a book off the
// list, so a stray click can't delete it.
export default function WantToReadRemove({
  title,
  busy,
  onConfirm,
}: WantToReadRemoveProps) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div
        role="group"
        aria-label={`Confirm removing ${title}`}
        className="flex items-center gap-2"
      >
        <span className="text-sm font-medium text-ink-soft">Remove?</span>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="btn btn-danger btn-sm"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          {busy ? "Removing..." : "Yes, remove"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={busy}
          className="btn btn-secondary btn-sm"
        >
          Keep
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      disabled={busy}
      aria-label={`Remove ${title} from Want to Read`}
      className="btn btn-danger-ghost btn-sm"
    >
      <Trash2 className="h-3.5 w-3.5" />
      Remove
    </button>
  );
}
