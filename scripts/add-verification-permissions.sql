-- Add creator verification permissions
INSERT INTO permissions (
  name,
  description,
  type,
  admin_access,
  creator_access,
  user_access,
  guest_access,
  bass_coins_enabled,
  default_reward,
  created_at,
  updated_at
) VALUES (
  'verify-creator',
  'Allows users to claim and verify creator pages',
  'feature',
  true,                -- Admin access
  true,                -- Creator access
  true,                -- Regular user access
  false,               -- Guest access (guests should login)
  true,                -- Enable Bass Coins for verification
  250,                 -- Default reward for successful verification
  NOW(),
  NOW()
);

INSERT INTO permissions (
  name,
  description,
  type,
  admin_access,
  creator_access,
  user_access,
  guest_access,
  created_at,
  updated_at
) VALUES (
  'manage-verification-requests',
  'Allows admins to review and manage verification requests',
  'feature',
  true,                -- Admin access
  false,               -- Creator access
  false,               -- Regular user access
  false,               -- Guest access
  NOW(),
  NOW()
);