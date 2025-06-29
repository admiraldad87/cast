-- Table: creator_followers
-- Rows: 21

ALTER TABLE creator_followers DISABLE TRIGGER ALL;
TRUNCATE TABLE creator_followers CASCADE;

INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (14, 1, 5, '2025-03-31T23:27:17.931Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (18, 6, 5, '2025-04-09T22:24:32.860Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (19, 5, 5, '2025-04-09T22:24:35.355Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (23, 6, 4, '2025-04-09T22:40:16.716Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (27, 5, 4, '2025-04-09T23:10:06.295Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (28, 1, 17, '2025-04-10T00:56:31.588Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (29, 7, 17, '2025-04-10T00:56:35.358Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (30, 6, 17, '2025-04-10T00:56:38.201Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (31, 5, 17, '2025-04-10T00:56:41.884Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (33, 7, 4, '2025-04-10T21:46:54.004Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (34, 6, 16, '2025-04-10T22:45:16.227Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (35, 5, 16, '2025-04-10T22:45:22.878Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (36, 1, 16, '2025-04-10T22:45:27.301Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (37, 1, 4, '2025-04-27T12:47:55.955Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (38, 1, 22, '2025-05-05T00:57:30.761Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (40, 19, 5, '2025-05-09T16:20:34.289Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (41, 20, 5, '2025-05-09T16:20:43.212Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (42, 18, 5, '2025-05-09T16:20:46.995Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (43, 17, 5, '2025-05-09T16:20:50.121Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (44, 16, 5, '2025-05-09T16:20:53.528Z');
INSERT INTO creator_followers (id, creator_id, follower_id, created_at) VALUES (45, 19, 4, '2025-05-15T01:19:25.632Z');

ALTER TABLE creator_followers ENABLE TRIGGER ALL;
