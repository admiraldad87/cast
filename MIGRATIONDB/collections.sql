-- Table: collections
-- Rows: 7

ALTER TABLE collections DISABLE TRIGGER ALL;
TRUNCATE TABLE collections CASCADE;

INSERT INTO collections (is_public, created_at, updated_at, id, user_id, name, description, cover_url) VALUES (true, '2025-01-26T04:25:03.993Z', '2025-02-16T17:52:35.095Z', 1, 5, 'test test ', 'test test', 'https://images.unsplash.com/photo-1449158743715-0a90ebb6d8d8');
INSERT INTO collections (is_public, created_at, updated_at, id, user_id, name, description, cover_url) VALUES (true, '2025-01-26T19:13:23.150Z', '2025-03-02T14:06:57.441Z', 2, 4, 'demo collection', 'collection demo', 'https://images.unsplash.com/photo-1516132006923-6cf348e5dee2');
INSERT INTO collections (is_public, created_at, updated_at, id, user_id, name, description, cover_url) VALUES (true, '2025-01-27T18:07:11.497Z', '2025-03-02T21:22:15.464Z', 3, 4, 'wdsd', 'sdssa', 'https://images.unsplash.com/photo-1514924013411-cbf25faa35bb');
INSERT INTO collections (is_public, created_at, updated_at, id, user_id, name, description, cover_url) VALUES (false, '2025-03-22T22:06:23.466Z', '2025-03-22T22:06:23.466Z', 5, 4, 'random 3-22 test 3', 'this is the 3rd test', '/uploads/2e5fe95838ee5e57cdb5b1f3b72332b8.png');
INSERT INTO collections (is_public, created_at, updated_at, id, user_id, name, description, cover_url) VALUES (false, '2025-03-21T04:59:13.946Z', '2025-03-23T10:28:32.398Z', 4, 4, 'My favorite topwater hits', 'This is a collection of topwater hits from my top creators', '');
INSERT INTO collections (is_public, created_at, updated_at, id, user_id, name, description, cover_url) VALUES (true, '2025-04-10T15:39:34.478Z', '2025-04-10T15:39:34.984Z', 6, 4, 'Southern Ohio Videos', '', 'https://i.ytimg.com/vi/tzFgYX_ztKY/hqdefault.jpg');
INSERT INTO collections (is_public, created_at, updated_at, id, user_id, name, description, cover_url) VALUES (true, '2025-05-04T22:55:52.771Z', '2025-05-05T18:25:12.357Z', 7, 22, 'My favorite ', '', 'https://i.ytimg.com/vi/ukAbnUI7sEk/hqdefault.jpg');

ALTER TABLE collections ENABLE TRIGGER ALL;
