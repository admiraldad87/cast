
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
-- User-level cast permissions
('create_cast', 'Ability to create new casts', 'feature', true, true, true, false),
('edit_own_cast', 'Ability to edit own casts', 'feature', true, true, false, false),
('delete_own_cast', 'Ability to delete own casts', 'feature', true, true, false, false),
('collect_cast', 'Ability to collect casts', 'feature', true, true, true, false),
('comment_cast', 'Ability to comment on casts', 'feature', true, true, true, false),

-- User-level collection permissions
('manage_own_collections', 'Ability to manage personal collections', 'feature', true, true, true, false),

-- Admin-level permissions
('manage_all_casts', 'Ability to manage all casts', 'feature', true, false, false, false),
('manage_all_collections', 'Ability to manage all collections', 'feature', true, false, false, false);
