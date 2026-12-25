import { BookSuggestion } from "@/types";

export function toBookRef(book: BookSuggestion) {
  if (book.id) return { bookId: book.id };
  return {
    title: book.title,
    author: book.author,
    isbn: book.isbn || undefined,
    coverImage: book.coverImage || undefined,
    genre: book.genre || undefined,
    pageCount: book.pageCount || undefined,
  };
}
