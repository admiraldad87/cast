-- First ensure admins have access to everything
INSERT INTO permissions (name, description, type, admin_access, creator_access, user_access, guest_access)
VALUES 
-- Public pages
('home', 'Access to home page', 'page', true, true, true, true),
('creators', 'Access to creators listing page', 'page', true, true, true, true),
('creator', 'Access to individual creator pages', 'page', true, true, true, true),
('not-found', 'Access to 404 page', 'page', true, true, true, true),

-- Auth required pages
('profile', 'Access to user profile', 'page', true, true, true, false),
('collections', 'Access to collections page', 'page', true, true, true, false),
('add-cast', 'Access to add cast page', 'page', true, true, true, false),
('creeks', 'Access to creeks page', 'page', true, true, true, false),
('edit-creator', 'Access to creator edit page', 'page', true, true, true, false),

-- Admin pages
('admin', 'Access to admin dashboard', 'page', true, false, false, false),
('admin_users', 'Access to user management', 'page', true, false, false, false),
('admin_menu', 'Access to menu management', 'page', true, false, false, false),
('admin_casts', 'Access to cast management', 'page', true, false, false, false),
('admin_creators', 'Access to creator management', 'page', true, false, false, false),
('admin_creeks', 'Access to creek management', 'page', true, false, false, false),
('admin_categories', 'Access to category management', 'page', true, false, false, false),
('admin_blog_categories', 'Access to blog category management', 'page', true, false, false, false),
('admin_permissions', 'Access to permissions management', 'page', true, false, false, false);

-- Add feature permissions
INSERT INTO permissions (name, description, type, admin_access, creator_access, user_access, guest_access)
VALUES
('create_cast', 'Ability to create new casts', 'feature', true, true, true, false),
('edit_cast', 'Ability to edit own casts', 'feature', true, true, false, false),
('delete_cast', 'Ability to delete own casts', 'feature', true, true, false, false),
('collect_cast', 'Ability to collect casts', 'feature', true, true, true, false),
('comment_cast', 'Ability to comment on casts', 'feature', true, true, true, false),
('manage_collections', 'Ability to manage personal collections', 'feature', true, true, true, false),
('collect_casts', 'Ability to add casts to collections', 'feature', true, true, true, false),
-- Tutorial Management
('create_tutorial', 'Ability to create new tutorials', 'feature', true, true, false, false),
('edit_tutorial', 'Ability to edit tutorials', 'feature', true, true, false, false),
('delete_tutorial', 'Ability to delete tutorials', 'feature', true, true, false, false),
('view_tutorial_stats', 'Ability to view tutorial statistics', 'feature', true, true, false, false),

-- Tutorial Pages
('tutorials', 'Access to tutorials listing page', 'page', true, true, true, true),
('tutorial_editor', 'Access to tutorial editor page', 'page', true, true, false, false),
('tutorial_stats', 'Access to tutorial statistics page', 'page', true, true, false, false);

-- Add Bass Coins rewards for tutorial-related actions
INSERT INTO bass_coins_feature_rewards (feature_id, reward_amount, is_active)
SELECT 
  p.id,
  CASE 
    WHEN p.name = 'create_tutorial' THEN 10.00
    WHEN p.name = 'edit_tutorial' THEN 5.00
  END as reward_amount,
  true as is_active
FROM permissions p
WHERE p.name IN ('create_tutorial', 'edit_tutorial');