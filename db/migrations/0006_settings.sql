-- Prisregler, som udlejeren kan rette i administrationen. Rent additiv og idempotent.
CREATE TABLE IF NOT EXISTS "app_setting" (
  "key" text PRIMARY KEY,
  "value" jsonb NOT NULL,
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
