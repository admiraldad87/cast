
-- Header Menu Items
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active)
VALUES 
('Home', '/', 'Home', 'header', 'guest', 10, true),
('Explore Creeks', '/creeks', 'Compass', 'header', 'guest', 20, true),
('Latest Casts', '/casts', 'Cast', 'header', 'guest', 30, true),
('Notifications', '/notifications', 'Bell', 'header', 'user', 40, true),
('Profile', '/profile', 'User', 'header', 'user', 50, true);

-- Sidebar Menu Items - Discovery Section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active)
VALUES ('Discovery', '#', 'Search', 'main', 'guest', 100, true);

DO $$ 
DECLARE discovery_id integer;
BEGIN
    SELECT id INTO discovery_id FROM menu_items WHERE label = 'Discovery' AND menu_type = 'main';
    
    INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
    VALUES 
    ('Popular Creeks', '/popular-creeks', 'Trending', 'main', 'guest', 110, true, discovery_id),
    ('Featured Casts', '/featured-casts', 'Star', 'main', 'guest', 120, true, discovery_id),
    ('Trending Locations', '/trending', 'MapPin', 'main', 'guest', 130, true, discovery_id),
    ('Community Collections', '/collections', 'Users', 'main', 'guest', 140, true, discovery_id),
    ('Creator Spotlights', '/creators', 'Sparkles', 'main', 'guest', 150, true, discovery_id);
END $$;

-- Sidebar Menu Items - Personal Section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active)
VALUES ('Personal', '#', 'User', 'main', 'user', 200, true);

DO $$ 
DECLARE personal_id integer;
BEGIN
    SELECT id INTO personal_id FROM menu_items WHERE label = 'Personal' AND menu_type = 'main';
    
    INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
    VALUES 
    ('My Favorite Creeks', '/my-creeks', 'Heart', 'main', 'user', 210, true, personal_id),
    ('My Collections', '/my-collections', 'Folder', 'main', 'user', 220, true, personal_id),
    ('My Casts', '/my-casts', 'Video', 'main', 'user', 230, true, personal_id),
    ('Saved Locations', '/saved-locations', 'Bookmark', 'main', 'user', 240, true, personal_id),
    ('Bass Coins Balance', '/bass-coins', 'Coins', 'main', 'user', 250, true, personal_id);
END $$;

-- Sidebar Menu Items - Community Section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active)
VALUES ('Community', '#', 'Users', 'main', 'guest', 300, true);

DO $$ 
DECLARE community_id integer;
BEGIN
    SELECT id INTO community_id FROM menu_items WHERE label = 'Community' AND menu_type = 'main';
    
    INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
    VALUES 
    ('Creators to Follow', '/creators-to-follow', 'UserPlus', 'main', 'user', 310, true, community_id),
    ('Recent Activity', '/activity', 'Activity', 'main', 'guest', 320, true, community_id),
    ('Leaderboards', '/leaderboards', 'Trophy', 'main', 'guest', 330, true, community_id),
    ('Events & Meetups', '/events', 'Calendar', 'main', 'guest', 340, true, community_id),
    ('Community Guidelines', '/guidelines', 'Shield', 'main', 'guest', 350, true, community_id);
END $$;

-- Sidebar Menu Items - Resources Section
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active)
VALUES ('Resources', '#', 'HelpCircle', 'main', 'guest', 400, true);

DO $$ 
DECLARE resources_id integer;
BEGIN
    SELECT id INTO resources_id FROM menu_items WHERE label = 'Resources' AND menu_type = 'main';
    
    INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active, parent_id)
    VALUES 
    ('Weather Updates', '/weather', 'Cloud', 'main', 'guest', 410, true, resources_id),
    ('Creek Conditions', '/conditions', 'Droplets', 'main', 'guest', 420, true, resources_id),
    ('Fishing Tips', '/tips', 'Lightbulb', 'main', 'guest', 430, true, resources_id),
    ('Conservation News', '/conservation', 'Leaf', 'main', 'guest', 440, true, resources_id),
    ('Help & Support', '/help', 'LifeBuoy', 'main', 'guest', 450, true, resources_id);
END $$;
