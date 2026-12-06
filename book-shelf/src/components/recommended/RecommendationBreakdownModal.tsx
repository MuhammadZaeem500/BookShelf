"use client";
import LegalModal from "@/components/ui/LegalModal";
import BookCover from "@/components/ui/BookCover";
import { Book } from "@/types/books";

export default function RecommendationBreakdownModal({ book, isOpen, onClose, actions, why }: { book: Book; isOpen: boolean; onClose: () => void; actions?: React.ReactNode; why?: string }) {
  return <LegalModal isOpen={isOpen} onClose={onClose} title={book.title} lastUpdated=""><div className="space-y-5"><div className="flex min-w-0 gap-4"><BookCover title={book.title} author={book.author} src={book.coverImage || book.coverUrl || null} className="w-24 shrink-0" /><div className="min-w-0"><p className="font-semibold text-ink">{book.author}</p>{book.genre && <p className="mt-1 text-sm text-ink-soft">{book.genre}</p>}{book.pageCount && <p className="mt-1 text-sm text-ink-soft">{book.pageCount} pages</p>}</div></div>{why && <p><strong className="text-ink">Why recommended:</strong> {why}</p>}{book.description && <p>{book.description}</p>}<div className="flex flex-wrap gap-2">{actions}</div></div></LegalModal>;
}
