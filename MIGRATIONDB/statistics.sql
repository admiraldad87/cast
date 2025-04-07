-- Table: statistics
-- Rows: 1

ALTER TABLE statistics DISABLE TRIGGER ALL;
TRUNCATE TABLE statistics CASCADE;

INSERT INTO statistics (id, date, total_casts, total_creators, total_collections, total_users, total_comments, total_likes, active_users, top_categories, created_at) VALUES (1, '2025-02-09T00:00:00.000Z', 9, 4, 3, 2, 0, 0, 0, '{"Bass Fishing":2,"Creek Fishing":2}', '2025-02-09T04:25:59.704Z');

ALTER TABLE statistics ENABLE TRIGGER ALL;
