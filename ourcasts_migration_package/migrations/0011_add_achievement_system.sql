-- Create bass_coins_achievements table
CREATE TABLE IF NOT EXISTS bass_coins_achievements (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  reward_amount NUMERIC(10,2) NOT NULL,
  requirement JSONB NOT NULL, -- {type: 'balance'|'streak'|'transactions'|'engagement'|'content', value: number}
  icon TEXT, -- Icon identifier for the achievement badge
  tier TEXT NOT NULL DEFAULT 'bronze', -- bronze, silver, gold, platinum
  category TEXT NOT NULL, -- 'engagement', 'content', 'community', 'streak'
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create user_achievements table to track earned achievements
CREATE TABLE IF NOT EXISTS user_achievements (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id INTEGER NOT NULL REFERENCES bass_coins_achievements(id) ON DELETE CASCADE,
  earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, achievement_id)
);

-- Create bass_coins_leaderboard table
CREATE TABLE IF NOT EXISTS bass_coins_leaderboard (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_earned NUMERIC(10,2) NOT NULL DEFAULT 0,
  weekly_earned NUMERIC(10,2) NOT NULL DEFAULT 0,
  monthly_earned NUMERIC(10,2) NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  last_earned_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id)
);

-- Create bass_coins_feature_stats table for tracking feature usage
CREATE TABLE IF NOT EXISTS bass_coins_feature_stats (
  id SERIAL PRIMARY KEY,
  feature_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  total_awarded NUMERIC(10,2) NOT NULL DEFAULT 0,
  times_used INTEGER NOT NULL DEFAULT 0,
  unique_users INTEGER NOT NULL DEFAULT 0,
  last_used_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(feature_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_achievement_id ON user_achievements(achievement_id);
CREATE INDEX IF NOT EXISTS idx_bass_coins_leaderboard_weekly_earned ON bass_coins_leaderboard(weekly_earned DESC);
CREATE INDEX IF NOT EXISTS idx_bass_coins_leaderboard_monthly_earned ON bass_coins_leaderboard(monthly_earned DESC);
CREATE INDEX IF NOT EXISTS idx_bass_coins_leaderboard_total_earned ON bass_coins_leaderboard(total_earned DESC);

-- Seed initial achievement categories
INSERT INTO bass_coins_achievements (name, description, reward_amount, requirement, icon, tier, category)
VALUES
-- Engagement achievements
('First Comment', 'Leave your first comment on a cast', 5.00, '{"type": "comments", "value": 1}', 'message-square', 'bronze', 'engagement'),
('Active Commenter', 'Leave 10 comments on casts', 10.00, '{"type": "comments", "value": 10}', 'message-square', 'silver', 'engagement'),
('Community Voice', 'Leave 50 comments on casts', 25.00, '{"type": "comments", "value": 50}', 'message-square', 'gold', 'engagement'),
('Conversation Master', 'Leave 100 comments on casts', 50.00, '{"type": "comments", "value": 100}', 'message-square', 'platinum', 'engagement'),

-- Collection achievements
('Collection Started', 'Create your first collection', 5.00, '{"type": "collections", "value": 1}', 'folder-plus', 'bronze', 'content'),
('Collection Curator', 'Create 5 collections', 15.00, '{"type": "collections", "value": 5}', 'folder-plus', 'silver', 'content'),
('Master Collector', 'Create 15 collections with at least 5 casts each', 50.00, '{"type": "collection_items", "value": 75}', 'folder-plus', 'gold', 'content'),

-- Streaks achievements
('First Day', 'Visit the site for the first time', 1.00, '{"type": "streak", "value": 1}', 'calendar', 'bronze', 'streak'),
('Three Day Streak', 'Visit the site for 3 consecutive days', 5.00, '{"type": "streak", "value": 3}', 'calendar', 'bronze', 'streak'),
('Weekly Streak', 'Visit the site for 7 consecutive days', 10.00, '{"type": "streak", "value": 7}', 'calendar', 'silver', 'streak'),
('Dedicated Fan', 'Visit the site for 30 consecutive days', 25.00, '{"type": "streak", "value": 30}', 'calendar', 'gold', 'streak'),
('Committed Member', 'Visit the site for 100 consecutive days', 100.00, '{"type": "streak", "value": 100}', 'calendar', 'platinum', 'streak'),

-- Community achievements
('First Follow', 'Follow your first creator', 5.00, '{"type": "follows", "value": 1}', 'user-plus', 'bronze', 'community'),
('Supporter', 'Follow 5 different creators', 10.00, '{"type": "follows", "value": 5}', 'users', 'silver', 'community'),
('Community Pillar', 'Follow 15 different creators and interact with their content', 30.00, '{"type": "follows", "value": 15}', 'users', 'gold', 'community'),

-- Content creation achievements
('First Cast', 'Create your first cast', 5.00, '{"type": "casts", "value": 1}', 'video', 'bronze', 'content'),
('Regular Creator', 'Create 10 casts', 15.00, '{"type": "casts", "value": 10}', 'video', 'silver', 'content'),
('Content Master', 'Create 50 casts', 50.00, '{"type": "casts", "value": 50}', 'video', 'gold', 'content'),
('Cast Superstar', 'Create 100 casts', 100.00, '{"type": "casts", "value": 100}', 'video', 'platinum', 'content'),

-- Balance achievements
('First Earnings', 'Earn your first 10 Bass Coins', 1.00, '{"type": "balance", "value": 10}', 'dollar-sign', 'bronze', 'engagement'),
('Growing Balance', 'Reach a balance of 100 Bass Coins', 10.00, '{"type": "balance", "value": 100}', 'dollar-sign', 'silver', 'engagement'),
('Bass Coins Saver', 'Reach a balance of 500 Bass Coins', 25.00, '{"type": "balance", "value": 500}', 'dollar-sign', 'gold', 'engagement'),
('Bass Coins Mogul', 'Reach a balance of 1000 Bass Coins', 50.00, '{"type": "balance", "value": 1000}', 'dollar-sign', 'platinum', 'engagement');