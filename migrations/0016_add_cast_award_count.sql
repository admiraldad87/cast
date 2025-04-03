-- Add awardCount column to casts table
ALTER TABLE casts ADD COLUMN award_count INTEGER DEFAULT 0 NOT NULL;

-- Comment explaining
COMMENT ON COLUMN casts.award_count IS 'Count of awards received on this cast. Used for award badges and sorting.';

-- Update existing casts with correct award counts
UPDATE casts 
SET award_count = (
  SELECT COUNT(*) 
  FROM awards 
  WHERE resource_type = 'cast' AND resource_id = casts.id
);