-- Add columns to comments table
ALTER TABLE "comments" 
  ADD COLUMN "upvotes" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "downvotes" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "sort_score" DECIMAL(10, 4) NOT NULL DEFAULT 0;

-- Create comment_votes table
CREATE TABLE IF NOT EXISTS "comment_votes" (
  "id" SERIAL PRIMARY KEY,
  "comment_id" INTEGER NOT NULL REFERENCES "comments"("id") ON DELETE CASCADE,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "vote_type" TEXT NOT NULL CHECK ("vote_type" IN ('upvote', 'downvote')),
  "created_at" TIMESTAMP DEFAULT NOW(),
  CONSTRAINT "user_comment_unique" UNIQUE ("user_id", "comment_id")
);

-- Create award_types table
CREATE TABLE IF NOT EXISTS "award_types" (
  "id" SERIAL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "icon_url" TEXT,
  "bass_coins_price" INTEGER NOT NULL,
  "tier" TEXT NOT NULL CHECK ("tier" IN ('bronze', 'silver', 'gold', 'platinum')),
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMP DEFAULT NOW()
);

-- Create awards table
CREATE TABLE IF NOT EXISTS "awards" (
  "id" SERIAL PRIMARY KEY,
  "award_type_id" INTEGER NOT NULL REFERENCES "award_types"("id"),
  "granted_by_user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "receiving_user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "resource_type" TEXT NOT NULL CHECK ("resource_type" IN ('cast', 'comment')),
  "resource_id" INTEGER NOT NULL,
  "message" TEXT,
  "created_at" TIMESTAMP DEFAULT NOW()
);

-- Insert default award types
INSERT INTO "award_types" ("name", "description", "bass_coins_price", "tier") VALUES
('Bronze Fish', 'A small token of appreciation', 5, 'bronze'),
('Silver Fish', 'An impressive contribution', 15, 'silver'),
('Gold Fish', 'An exceptional post', 50, 'gold'),
('Platinum Bass', 'One of the best contributions on the site', 100, 'platinum');

-- Create permissions for award system
INSERT INTO "permissions" ("name", "description", "type", "admin_access", "creator_access", "user_access", "guest_access", "bass_coins_enabled") VALUES
('give-awards', 'Ability to give awards to comments and casts', 'feature', TRUE, TRUE, TRUE, FALSE, TRUE),
('manage-awards', 'Ability to create and manage award types', 'feature', TRUE, FALSE, FALSE, FALSE, FALSE),
('upvote-comments', 'Ability to upvote comments', 'feature', TRUE, TRUE, TRUE, FALSE, TRUE),
('downvote-comments', 'Ability to downvote comments', 'feature', TRUE, TRUE, TRUE, FALSE, FALSE);

-- Set bass coins rewards for upvoting/awarding
INSERT INTO "bass_coins_feature_rewards" ("feature_id", "reward_amount", "cooldown_minutes")
SELECT id, 1.00, 60 FROM "permissions" WHERE "name" = 'upvote-comments';

INSERT INTO "bass_coins_feature_rewards" ("feature_id", "reward_amount", "cooldown_minutes")
SELECT id, 2.00, 120 FROM "permissions" WHERE "name" = 'give-awards';