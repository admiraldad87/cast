-- Migration: Add level_id to creators table

-- First, check if creator_levels table exists and create it if it doesn't
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'creator_levels'
    ) THEN
        CREATE TABLE creator_levels (
            id SERIAL PRIMARY KEY,
            level_number INTEGER NOT NULL UNIQUE,
            name TEXT NOT NULL,
            required_casts INTEGER NOT NULL,
            required_likes INTEGER NOT NULL,
            required_followers INTEGER NOT NULL,
            required_quality_score INTEGER,
            perks JSONB NOT NULL,
            badge_url TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            active BOOLEAN NOT NULL DEFAULT TRUE
        );
    END IF;
END
$$;

-- Now, check if level_id column exists in creators table and add it if it doesn't
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'creators' 
        AND column_name = 'level_id'
    ) THEN
        ALTER TABLE creators ADD COLUMN level_id INTEGER REFERENCES creator_levels(id);
    END IF;
END
$$;

-- Insert default levels if none exist
INSERT INTO creator_levels (level_number, name, required_casts, required_likes, required_followers, required_quality_score, perks)
SELECT 1, 'Newcomer', 0, 0, 0, 0, '{"features": ["basic_creator_profile", "cast_upload"]}'
WHERE NOT EXISTS (SELECT 1 FROM creator_levels WHERE level_number = 1);

INSERT INTO creator_levels (level_number, name, required_casts, required_likes, required_followers, required_quality_score, perks)
SELECT 2, 'Regular', 5, 10, 5, 50, '{"features": ["basic_creator_profile", "cast_upload", "comment_management"]}'
WHERE NOT EXISTS (SELECT 1 FROM creator_levels WHERE level_number = 2);

INSERT INTO creator_levels (level_number, name, required_casts, required_likes, required_followers, required_quality_score, perks)
SELECT 3, 'Established', 15, 50, 20, 70, '{"features": ["basic_creator_profile", "cast_upload", "comment_management", "analytics", "promotional_tools"]}'
WHERE NOT EXISTS (SELECT 1 FROM creator_levels WHERE level_number = 3);

INSERT INTO creator_levels (level_number, name, required_casts, required_likes, required_followers, required_quality_score, perks)
SELECT 4, 'Featured', 30, 200, 50, 80, '{"features": ["basic_creator_profile", "cast_upload", "comment_management", "analytics", "promotional_tools", "homepage_feature"]}'
WHERE NOT EXISTS (SELECT 1 FROM creator_levels WHERE level_number = 4);

INSERT INTO creator_levels (level_number, name, required_casts, required_likes, required_followers, required_quality_score, perks)
SELECT 5, 'Partner', 50, 500, 100, 90, '{"features": ["basic_creator_profile", "cast_upload", "comment_management", "analytics", "promotional_tools", "homepage_feature", "monetization", "early_access"]}'
WHERE NOT EXISTS (SELECT 1 FROM creator_levels WHERE level_number = 5);