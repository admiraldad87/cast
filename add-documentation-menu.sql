INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id) 
SELECT 'Documentation', '/admin/documentation', 'BookOpen', 'admin', 'admin', 9900, true, 
  (SELECT id FROM menu_items WHERE label = 'Content Management' AND menu_type = 'admin' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM menu_items WHERE label = 'Documentation' AND menu_type = 'admin'
);
