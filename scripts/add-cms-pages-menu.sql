-- Add CMS Pages menu item to Content Management section
DO $$
DECLARE content_mgmt_id integer;
BEGIN
    -- First check if Content Management menu exists
    SELECT id INTO content_mgmt_id FROM menu_items WHERE label = 'Content Management' AND menu_type = 'admin';
    
    -- If Content Management menu exists, add CMS Pages as a submenu
    IF content_mgmt_id IS NOT NULL THEN
        -- Check if CMS Pages menu item already exists
        IF NOT EXISTS (SELECT 1 FROM menu_items WHERE label = 'CMS Pages' AND menu_type = 'admin') THEN
            -- Insert CMS Pages submenu
            INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
            VALUES ('CMS Pages', '/admin/pages', 'FileText', 'admin', 'admin', 2200, true, content_mgmt_id);
        END IF;
    ELSE
        -- If Content Management doesn't exist, add directly to admin menu
        IF NOT EXISTS (SELECT 1 FROM menu_items WHERE label = 'CMS Pages' AND menu_type = 'admin') THEN
            INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
            VALUES ('CMS Pages', '/admin/pages', 'FileText', 'admin', 'admin', 5000, true, null);
        END IF;
    END IF;
END $$;