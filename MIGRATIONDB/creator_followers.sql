-- Table: creator_followers
-- Rows: 4

ALTER TABLE creator_followers DISABLE TRIGGER ALL;
TRUNCATE TABLE creator_followers CASCADE;

INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (7, 6, 4, '2025-02-18T13:36:45.656Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (8, 5, 4, '2025-02-18T16:59:52.462Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (11, 7, 4, '2025-03-02T21:24:13.568Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (14, 1, 5, '2025-03-31T23:27:17.931Z');

ALTER TABLE creator_followers ENABLE TRIGGER ALL;
