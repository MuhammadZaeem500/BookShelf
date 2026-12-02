import { BooksCardProps } from "@/src/types";
import BookCover from "@/src/components/ui/BookCover";

export default function BooksCard({ imageSrc, title, author }: BooksCardProps) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <BookCover title={title} author={author} src={imageSrc} />

      <div className="min-w-0 space-y-0.5">
        <h3 className="line-clamp-2 font-serif text-base font-medium leading-snug text-ink">
          {title}
        </h3>
        <p className="line-clamp-1 text-sm text-ink-soft">{author}</p>
      </div>
    </div>
  );
}