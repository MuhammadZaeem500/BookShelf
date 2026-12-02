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

  return (
    <div className="space-y-1.5">
      <div
        className="flex items-center gap-1"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(value === n ? 0 : n)}
            onMouseEnter={() => setHover(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className="p-0.5 cursor-pointer"
          >
            <Star
              className={`w-9 h-9 transition-colors ${
                n <= shown
                  ? "text-[#C85A2B] fill-[#C85A2B]"
                  : "text-[#E0D8CE] fill-[#E0D8CE]"
              }`}
            />
          </button>
        ))}
      </div>
      <p className="text-xs h-4 font-medium text-[#C85A2B]">
        {RATING_LABELS[shown]}
      </p>
    </div>
  );
}
