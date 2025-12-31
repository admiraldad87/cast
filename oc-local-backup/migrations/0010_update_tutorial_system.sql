CREATE TABLE IF NOT EXISTS "tutorials" (
  "id" serial PRIMARY KEY,
  "title" text NOT NULL,
  "description" text,
  "icon" text,
  "total_reward" numeric(10,2) DEFAULT '0',
  "required_role" text DEFAULT 'user',
  "status" text DEFAULT 'draft',
  "is_onboarding" boolean DEFAULT false,
  "auto_start" boolean DEFAULT false,
  "skippable" boolean DEFAULT true,
  "trigger_page" text,
  "created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp DEFAULT CURRENT_TIMESTAMP,
  "created_by" integer REFERENCES "users"("id"),
  "updated_by" integer REFERENCES "users"("id")
);

CREATE TABLE IF NOT EXISTS "tutorial_steps" (
  "id" serial PRIMARY KEY,
  "tutorial_id" integer NOT NULL REFERENCES "tutorials"("id"),
  "title" text NOT NULL,
  "content" text NOT NULL,
  "step_type" text DEFAULT 'text',
  "step_reward" numeric(10,2) DEFAULT '0',
  "order" integer NOT NULL,
  "created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "user_tutorial_progress" (
  "id" serial PRIMARY KEY,
  "user_id" integer NOT NULL REFERENCES "users"("id"),
  "tutorial_id" integer NOT NULL REFERENCES "tutorials"("id"),
  "current_step_id" integer REFERENCES "tutorial_steps"("id"),
  "completed" boolean DEFAULT false,
  "skipped" boolean DEFAULT false,
  "started_at" timestamp DEFAULT CURRENT_TIMESTAMP,
  "completed_at" timestamp,
  UNIQUE("user_id", "tutorial_id")
);
