-- Add Verification Requests menu item to the admin menu
DO $$
DECLARE content_mgmt_id integer;
BEGIN
    -- First check if Content Management menu exists
    SELECT id INTO content_mgmt_id FROM menu_items WHERE label = 'Content Management' AND menu_type = 'admin';
    
    -- If Content Management menu exists, add Verification Requests as a submenu
    IF content_mgmt_id IS NOT NULL THEN
        -- Check if Verification Requests menu item already exists
        IF NOT EXISTS (SELECT 1 FROM menu_items WHERE label = 'Verification Requests' AND menu_type = 'admin') THEN
            -- Insert Verification Requests submenu
            INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
            VALUES ('Verification Requests', '/admin/verification-requests', 'CheckCircle', 'admin', 'admin', 2300, true, content_mgmt_id);
        END IF;
    ELSE
        -- If Content Management doesn't exist, add directly to admin menu
        IF NOT EXISTS (SELECT 1 FROM menu_items WHERE label = 'Verification Requests' AND menu_type = 'admin') THEN
            INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
            VALUES ('Verification Requests', '/admin/verification-requests', 'CheckCircle', 'admin', 'admin', 5000, true, null);
        END IF;
    END IF;
END $$;