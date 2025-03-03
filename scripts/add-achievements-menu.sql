-- Get the id of the Site Management menu item
DO $$
DECLARE site_mgmt_id integer;
BEGIN
    SELECT id INTO site_mgmt_id FROM menu_items WHERE label = 'Site Management' AND menu_type = 'admin';
    
    -- Add Gamification menu item
    INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
    VALUES ('Gamification', '/admin/gamification', 'Trophy', 'admin', 'admin', 4050, true, null);
    
    -- Get the id of the newly created Gamification menu item
    DECLARE gamification_id integer;
    SELECT id INTO gamification_id FROM menu_items WHERE label = 'Gamification' AND menu_type = 'admin';
    
    -- Add Achievements submenu
    INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
    VALUES ('Achievements', '/admin/achievements', 'Award', 'admin', 'admin', 4051, true, gamification_id);
    
    -- Add Bass Coins submenu
    INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
    VALUES ('Bass Coins', '/admin/bass-coins', 'Coins', 'admin', 'admin', 4052, true, gamification_id);
END $$;