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

-- Insert site management section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
VALUES 
('Site Management', '/admin/site', 'Settings', 'admin', 'admin', 4000, true, null);
