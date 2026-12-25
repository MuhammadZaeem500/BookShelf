// Genre and sample-book data lives with the rest of the shared landing data.
// This module remains as a stable import path for SEO/genre routes.
export {
  GENRES,
  SAMPLE_BOOKS,
  genres,
  samples,
  getBooksForGenre,
  getGenreBySlug,
  getGenreSlug,
} from "./landing-data";
export type { Genre, SampleBook } from "./landing-data";
