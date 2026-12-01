/**
 * Search Types
 */

export interface SearchBookResult {
  id: string;
  title: string;
  author: string;
  coverImage?: string;
  genre?: string;
  isbn?: string;
  releaseDate?: string;
}
