-- First, update the step_type enum to match our requirements
ALTER TABLE tutorial_steps 
DROP CONSTRAINT IF EXISTS tutorial_steps_step_type_check;

ALTER TABLE tutorial_steps 
ADD CONSTRAINT tutorial_steps_step_type_check 
CHECK (step_type IN ('text', 'action', 'microreward', 'completion'));

-- Insert the Bass Coins onboarding tutorial
INSERT INTO tutorials (
  title,
  description,
  icon,
  total_reward,
  status,
  created_by,
  updated_by,
  required_role
) VALUES (
  'Welcome to Bass Coins!',
  'Learn how to earn and use Bass Coins in our community',
  'coins',
  300.00,
  'published',
  4, -- Admin user ID
  4, -- Admin user ID
  'user'
) RETURNING id;

-- Get the inserted tutorial ID and create steps
DO $$
DECLARE
  tutorial_id INTEGER;
BEGIN
  SELECT id INTO tutorial_id FROM tutorials WHERE title = 'Welcome to Bass Coins!' ORDER BY id DESC LIMIT 1;

  -- Insert tutorial steps
  INSERT INTO tutorial_steps (
    tutorial_id,
    step_number,
    title,
    content,
    step_type,
    step_reward,
    action_target,
    verification_criteria
  ) VALUES
  (
    tutorial_id,
    1,
    'Welcome to Bass Coins',
    'Bass Coins are our community currency that you can earn by participating in various activities.',
    'text',
    50.00,
    NULL,
    '{"type": "click", "element": ".next-button"}'
  ),
  (
    tutorial_id,
    2,
    'Earning Bass Coins',
    'You can earn Bass Coins by creating content, participating in discussions, and completing tutorials like this one!',
    'text',
    50.00,
    NULL,
    '{"type": "click", "element": ".next-button"}'
  ),
  (
    tutorial_id,
    3,
    'Check Your Balance',
    'Click on your profile to see your Bass Coins balance and transaction history.',
    'action',
    100.00,
    '.profile-menu',
    '{"type": "click", "element": ".profile-menu", "input_required": true}'
  ),
  (
    tutorial_id,
    4,
    'First Reward',
    'Here''s your first Bass Coins reward for learning about our community currency!',
    'microreward',
    50.00,
    NULL,
    '{"type": "click", "element": ".claim-reward-button"}'
  ),
  (
    tutorial_id,
    5,
    'Congratulations!',
    'You''ve completed the Bass Coins tutorial! Keep participating to earn more rewards!',
    'completion',
    50.00,
    NULL,
    '{"type": "click", "element": ".complete-button", "award_completion": true}'
  );
END $$;