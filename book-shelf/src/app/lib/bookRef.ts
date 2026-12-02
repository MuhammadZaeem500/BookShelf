import { BookSuggestion } from "@/src/types";

// What POST /books/add needs to identify a book: books already in the app are
// referenced by id; external ones send their details so the backend can create
// the record (including the real cover and page count).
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
