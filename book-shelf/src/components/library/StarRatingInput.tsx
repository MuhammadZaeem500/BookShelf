"use client";

import { useState } from "react";
import { Star } from "lucide-react";

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

interface StarRatingInputProps {
  // Whole or half stars, from 0 (not rated) to 5, in 0.5 steps
  value: number;
  onChange: (value: number) => void;
}

// Each star has a left half (n - 0.5) and a right half (n). Clicking the value
// that is already selected clears the rating.
export default function StarRatingInput({
  value,
  onChange,
}: StarRatingInputProps) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  // Which half of the star the pointer is over, as a rating value
  const valueAt = (
    e: React.MouseEvent<HTMLButtonElement>,
    star: number,
  ): number => {
    const rect = e.currentTarget.getBoundingClientRect();
    return e.clientX - rect.left < rect.width / 2 ? star - 0.5 : star;
  };

  // Arrow keys move by half a star; Home clears it, End gives five stars
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, value + 0.5));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(0, value - 0.5));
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
          value ? `${value} of 5, ${RATING_LABELS[Math.ceil(value)]}` : "Not rated"
        }
        onKeyDown={onKeyDown}
        onMouseLeave={() => setHover(0)}
        className="inline-flex items-center gap-0.5 rounded-lg"
      >
        {[1, 2, 3, 4, 5].map((n) => {
          // How much of this star is filled: 0, 0.5 or 1
          const fill = Math.max(0, Math.min(1, shown - (n - 1)));
          return (
            <button
              key={n}
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                const next = valueAt(e, n);
                onChange(value === next ? 0 : next);
              }}
              onMouseMove={(e) => setHover(valueAt(e, n))}
              onMouseEnter={(e) => setHover(valueAt(e, n))}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              className="relative flex h-11 w-10 cursor-pointer items-center justify-center rounded-md"
            >
              <span className="relative block h-8 w-8">
                <Star className="absolute inset-0 h-8 w-8 fill-subtle text-line" />
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${fill * 100}%` }}
                >
                  <Star
                    className={`h-8 w-8 fill-star text-star transition-transform duration-150 ${
                      fill > 0 ? "scale-105" : ""
                    }`}
                  />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="flex h-5 items-center gap-2 text-xs font-medium">
        {shown ? (
          <>
            <span className="font-semibold text-ink">
              {shown.toFixed(1)} / 5
            </span>
            <span className="text-muted">{RATING_LABELS[Math.ceil(shown)]}</span>
          </>
        ) : (
          <span className="text-muted">Tap a star to rate</span>
        )}
      </p>
    </div>
  );
}
