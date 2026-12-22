-- Billeder, der er uploadet i administrationen (nedskaleret til ca. 200 KB). Rent additiv og idempotent.
CREATE TABLE IF NOT EXISTS "machine_image" (
  "id" text PRIMARY KEY,
  "data" bytea NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
