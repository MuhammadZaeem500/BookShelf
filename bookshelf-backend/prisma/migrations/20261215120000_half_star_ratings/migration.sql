-- Ratings move from whole stars to half stars (0.5 steps).
-- Existing whole-number ratings convert losslessly.
ALTER TABLE "Review" ALTER COLUMN "rating" SET DATA TYPE DOUBLE PRECISION;
