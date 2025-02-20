-- Insert default admin menu items
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
VALUES 
('Dashboard', '/admin', 'LayoutDashboard', 'admin', 'admin', 1000, true, null);

-- Insert content management section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
VALUES 
('Content Management', '/admin/content', 'FileText', 'admin', 'admin', 2000, true, null);

-- Insert user management section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
VALUES 
('User Management', '/admin/users', 'Users', 'admin', 'admin', 3000, true, null);

-- Get the id of the User Management menu item
DO $$
DECLARE user_mgmt_id integer;
BEGIN
    SELECT id INTO user_mgmt_id FROM menu_items WHERE label = 'User Management' AND menu_type = 'admin';

    -- Insert user permissions submenu
    INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
    VALUES ('User Permissions', '/admin/user-permissions', 'Shield', 'admin', 'admin', 3100, true, user_mgmt_id);
END $$;

-- Insert site management section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
VALUES 
('Site Management', '/admin/site', 'Settings', 'admin', 'admin', 4000, true, null);

-- Insert tutorial management section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
VALUES 
('Tutorial Builder', '/admin/tutorial-builder', 'BookOpen', 'admin', 'admin', 5000, true, null);