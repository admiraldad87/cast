-- Add award_count column to comments table
ALTER TABLE comments ADD COLUMN IF NOT EXISTS award_count INTEGER NOT NULL DEFAULT 0;

-- Update existing comments with award counts
UPDATE comments
SET award_count = (
    SELECT COUNT(*) FROM awards 
    WHERE awards.resource_type = 'comment' 
    AND awards.resource_id = comments.id
);