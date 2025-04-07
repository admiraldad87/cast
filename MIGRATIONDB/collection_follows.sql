-- Table: collection_follows
-- Rows: 2

ALTER TABLE collection_follows DISABLE TRIGGER ALL;
TRUNCATE TABLE collection_follows CASCADE;

INSERT INTO collection_follows (id, user_id, collection_id, created_at) VALUES (1, 5, 3, '2025-02-16T04:15:20.659Z');
INSERT INTO collection_follows (id, user_id, collection_id, created_at) VALUES (6, 4, 1, '2025-02-16T19:17:26.912Z');

ALTER TABLE collection_follows ENABLE TRIGGER ALL;
