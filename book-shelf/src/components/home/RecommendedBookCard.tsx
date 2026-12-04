import { RecommendedBookProps } from "@/src/types";
import { Plus } from "lucide-react";
import BookCover from "@/src/components/ui/BookCover";

export default function RecommendedBookCard({
  title,
  author,
  rating,
  coverImage,
  onAdd,
}: RecommendedBookProps) {
  const stars = Math.max(0, Math.min(5, Math.round(rating || 0)));

  return (
    <div className="liquid-glass flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-sm transition-colors hover:border-accent/40">
      <div className="flex min-w-0 items-center gap-3.5">
        <BookCover
          title={title}
          author={author}
          src={coverImage}
          compact
          className="w-14"
        />

        <div className="min-w-0 space-y-1">
          <h4 className="line-clamp-2 font-serif text-base font-medium leading-snug text-ink">
            {title}
          </h4>
          <p className="line-clamp-1 text-sm text-ink-soft">{author}</p>

          {stars > 0 && (
            <div
              className="flex items-center text-xs text-star"
              aria-label={`Rated ${stars} out of 5`}
            >
              {"★".repeat(stars)}
              <span className="text-line">{"★".repeat(5 - stars)}</span>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="btn btn-secondary h-10 w-10 shrink-0 rounded-full p-0"
        aria-label={`Add ${title} to Want to Read`}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
