"use client";

import { useState } from "react";
import { Star } from "lucide-react";

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

interface StarRatingInputProps {
  value: number;
  onChange: (value: number) => void;
}

// Clicking the currently selected star again clears the rating.
export default function StarRatingInput({
  value,
  onChange,
}: StarRatingInputProps) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  // Arrow keys change the rating; Home clears it, End gives five stars
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, value + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(0, value - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(0);
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(5);
    }
  };

  return (
    <div className="space-y-1.5">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Your rating"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={value}
        aria-valuetext={
          value ? `${value} of 5, ${RATING_LABELS[value]}` : "Not rated"
        }
        onKeyDown={onKeyDown}
        onMouseLeave={() => setHover(0)}
        className="inline-flex items-center gap-0.5 rounded-lg"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            tabIndex={-1}
            onClick={() => onChange(value === n ? 0 : n)}
            onMouseEnter={() => setHover(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className="flex h-11 w-10 cursor-pointer items-center justify-center rounded-md"
          >
            <Star
              className={`h-8 w-8 transition-all duration-150 ${
                n <= shown
                  ? "scale-105 fill-star text-star"
                  : "fill-subtle text-line"
              }`}
            />
          </button>
        ))}
      </div>
      <p className="flex h-5 items-center gap-2 text-xs font-medium">
        {shown ? (
          <>
            <span className="font-semibold text-ink">
              {shown.toFixed(1)} / 5
            </span>
            <span className="text-muted">{RATING_LABELS[shown]}</span>
          </>
        ) : (
          <span className="text-muted">Tap a star to rate</span>
        )}
      </p>
    </div>
  );
}
