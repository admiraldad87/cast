-- Table: categories
-- Rows: 18

ALTER TABLE categories DISABLE TRIGGER ALL;
TRUNCATE TABLE categories CASCADE;

INSERT INTO categories (id, created_at, name, description, image_url) VALUES (2, '2025-01-26T02:26:49.331Z', 'Fly Fishing', 'Fly fishing techniques and catches', NULL);
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (3, '2025-01-26T02:26:49.331Z', 'Ice Fishing', 'Winter fishing through ice', NULL);
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (4, '2025-01-26T02:26:49.331Z', 'Deep Sea Fishing', 'Ocean and deep water fishing', NULL);
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (5, '2025-01-26T02:26:49.331Z', 'River Fishing', 'Fishing in rivers and streams', NULL);
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (6, '2025-01-26T02:26:49.331Z', 'Lake Fishing', 'Fishing in lakes and ponds', NULL);
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (7, '2025-01-26T02:26:49.331Z', 'Trout Fishing', 'Specifically about trout fishing', NULL);
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (8, '2025-01-26T02:26:49.331Z', 'Carp Fishing', 'Tips and techniques for carp fishing', NULL);
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (9, '2025-01-26T03:01:08.473Z', 'River Bass', 'Techniques and spots for catching bass in rivers', 'https://api.iconify.design/game-icons/bass.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (10, '2025-01-26T03:01:08.473Z', 'Creek Fishing', 'Small water bass fishing techniques and locations', 'https://api.iconify.design/mdi/river.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (11, '2025-01-26T03:01:08.473Z', 'Smallmouth Bass', 'Targeting smallmouth bass in moving water', 'https://api.iconify.design/game-icons/fish.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (12, '2025-01-26T03:01:08.473Z', 'Largemouth Bass', 'Largemouth bass fishing in river systems', 'https://api.iconify.design/game-icons/giant-fish.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (14, '2025-01-26T03:01:08.473Z', 'Kayak Fishing', 'Bass fishing from a kayak in moving water', 'https://api.iconify.design/mdi/kayaking.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (15, '2025-01-26T03:01:08.473Z', 'Wade Fishing', 'Techniques for wade fishing in creeks and small rivers', 'https://api.iconify.design/mdi/waves.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (16, '2025-01-26T03:01:08.473Z', 'Spring Patterns', 'Spring bass fishing patterns in rivers and creeks', 'https://api.iconify.design/mdi/flower.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (17, '2025-01-26T03:01:08.473Z', 'Summer Patterns', 'Summer bass fishing strategies for moving water', 'https://api.iconify.design/mdi/sun.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (18, '2025-01-26T03:01:08.473Z', 'Fall Patterns', 'Fall bass fishing techniques in rivers and creeks', 'https://api.iconify.design/mdi/leaf.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (13, '2025-01-26T03:01:08.473Z', 'Bank Fishing', 'Fishing from the bank in creeks and rivers', 'https://api.iconify.design/mdi/shore.svg');
INSERT INTO categories (id, created_at, name, description, image_url) VALUES (1, '2025-01-26T02:26:49.331Z', 'Bass Fishing', 'Videos about catching bass', '');

ALTER TABLE categories ENABLE TRIGGER ALL;
