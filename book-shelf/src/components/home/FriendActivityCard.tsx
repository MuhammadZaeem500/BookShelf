import { FriendActivityProps } from "@/src/types";
import BookCover from "@/src/components/ui/BookCover";

export default function FriendActivityCard({
  initials,
  avatarBg,
  name,
  action,
  bookTitle,
  rating,
  timeAgo,
  coverImage,
}: FriendActivityProps) {
  return (
    <div className="liquid-glass flex min-w-0 items-center justify-between gap-3 border-b border-line p-4 transition-colors last:border-b-0 hover:bg-subtle/60">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white shadow-sm"
          style={{ backgroundColor: avatarBg }}
        >
          {initials}
        </div>

        <div className="min-w-0 space-y-0.5">
          <p className="text-sm text-ink">
            <span className="font-semibold">{name}</span>{" "}
            <span className="font-normal text-ink-soft">{action}</span>
          </p>
          <p className="line-clamp-2 font-serif text-sm font-medium text-ink">
            {bookTitle}
          </p>

          <div className="flex items-center gap-2 pt-0.5">
            {rating ? (
              <div
                className="flex items-center text-xs text-star"
                aria-label={`Rated ${rating} out of 5`}
              >
                {"★".repeat(rating)}
                <span className="text-line">{"★".repeat(5 - rating)}</span>
              </div>
            ) : null}
            <span className="meta">{timeAgo}</span>
          </div>
        </div>
      </div>

      <BookCover
        title={bookTitle}
        src={coverImage}
        compact
        className="w-12"
      />
    </div>
  );
}
