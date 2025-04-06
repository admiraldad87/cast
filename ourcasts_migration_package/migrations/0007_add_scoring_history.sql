
CREATE TABLE IF NOT EXISTS creator_scoring_history (
    id SERIAL PRIMARY KEY,
    creator_id INTEGER REFERENCES creators(id),
    internal_rating NUMERIC(5,2),
    content_quality_score NUMERIC(5,2),
    engagement_rate NUMERIC(5,2),
    total_likes INTEGER,
    total_views INTEGER,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_creator_scoring_history_creator_id ON creator_scoring_history(creator_id);
CREATE INDEX IF NOT EXISTS idx_creator_scoring_history_calculated_at ON creator_scoring_history(calculated_at);
