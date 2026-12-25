export const RATING_ERROR =
  'Rating must be between 0.5 and 5 in half-star steps (for example 3 or 3.5).';

export function isValidRating(rating: unknown): rating is number {
  return (
    typeof rating === 'number' &&
    Number.isFinite(rating) &&
    rating >= 0.5 &&
    rating <= 5 &&
    Number.isInteger(rating * 2)
  );
}
