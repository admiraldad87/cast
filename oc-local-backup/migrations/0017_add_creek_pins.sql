-- Create the creek_pins table if it doesn't exist
CREATE TABLE IF NOT EXISTS "creek_pins" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL,
  "creek_id" INTEGER NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("creek_id") REFERENCES "creeks" ("id") ON DELETE CASCADE,
  UNIQUE ("user_id", "creek_id")
);

-- Create index for faster lookups by user
CREATE INDEX IF NOT EXISTS "creek_pins_user_id_idx" ON "creek_pins" ("user_id");