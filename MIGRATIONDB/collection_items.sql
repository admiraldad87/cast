-- Table: collection_items
-- Rows: 15

ALTER TABLE collection_items DISABLE TRIGGER ALL;
TRUNCATE TABLE collection_items CASCADE;

INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (6, 2, 9, '2025-02-03T13:46:46.630Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (7, 3, 9, '2025-02-03T13:47:05.266Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (8, 2, 14, '2025-02-09T20:05:28.576Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (9, 3, 19, '2025-02-15T10:22:20.617Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (11, 3, 14, '2025-02-15T10:41:54.562Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (12, 1, 10, '2025-02-16T03:32:09.121Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (13, 1, 18, '2025-02-16T03:32:27.740Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (14, 1, 15, '2025-02-16T17:52:35.071Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (15, 2, 16, '2025-02-26T01:59:11.205Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (16, 3, 22, '2025-03-02T13:41:47.091Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (17, 2, 24, '2025-03-02T13:42:02.847Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (18, 3, 20, '2025-03-02T13:46:35.338Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (20, 3, 8, '2025-03-02T21:21:42.677Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (21, 3, 21, '2025-03-02T21:22:15.436Z');
INSERT INTO collection_items (id, collection_id, cast_id, created_at) VALUES (22, 4, 26, '2025-03-23T10:28:32.371Z');

ALTER TABLE collection_items ENABLE TRIGGER ALL;
