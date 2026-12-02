/**
 * Reviews & Diary Types
 */

import { Book } from "./books";

export interface Review {
  id: string;
  userId: string;
  bookId: string;
  content?: string;
  rating?: number;
  createdAt?: string;
  updatedAt?: string;
  book?: Book;
}

export interface DiaryEntry {
  id: string;
  bookId: string;
  content?: string;
  date: string;
  book: Book;
  review?: Review;
}

export interface LogBookRequest {
  bookId: string;
  content?: string;
}

export interface DateGroup {
  dateLabel: string;
  books: {
    id: string;
    title: string;
    author: string;
    rating: number;
    pages: number;
    coverUrl?: string;
    coverBg: string;
  }[];
}

export interface DiaryGroupItem {
  dateLabel: string;
  books: Array<{
    id: string;
    title: string;
    author: string;
    rating: number;
    pages: number;
    bookId?: string;
    review?: string;
    hasReview: boolean;
    coverGradient?: string;
    coverUrl?: string | null;
  }>;
}

export interface ReviewItem {
  id: string;
  title: string;
  author: string;
  rating: number;
  dateLabel: string;
  reviewText: string;
  coverGradient?: string;
  coverUrl?: string | null;
}
