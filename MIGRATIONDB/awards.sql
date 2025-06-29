-- Table: awards
-- Rows: 25

ALTER TABLE awards DISABLE TRIGGER ALL;
TRUNCATE TABLE awards CASCADE;

INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (7, 2, 4, 4, 25, '2025-04-09T02:16:40.448Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (8, 4, 4, 4, 17, '2025-04-09T02:17:09.731Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (9, 3, 4, 4, 10, '2025-04-09T02:17:20.230Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (10, 4, 16, 4, 15, '2025-04-09T21:41:29.718Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (11, 4, 16, 4, 10, '2025-04-09T21:41:52.024Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (12, 4, 4, 4, 9, '2025-04-09T21:42:56.839Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (13, 4, 17, 4, 19, '2025-04-10T00:55:28.952Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (14, 4, 17, 4, 19, '2025-04-10T01:10:25.669Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (15, 3, 4, 17, 33, '2025-04-10T15:42:11.184Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (16, 4, 4, 17, 34, '2025-04-10T17:39:38.343Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (17, 3, 4, 4, 10, '2025-04-10T19:48:49.290Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (18, 4, 4, 4, 15, '2025-04-10T21:47:24.324Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (19, 1, 5, 4, 14, '2025-04-11T01:59:00.335Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (20, 2, 4, 17, 32, '2025-04-14T01:36:51.236Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (21, 4, 4, 4, 16, '2025-04-20T20:02:10.002Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (22, 3, 4, 4, 16, '2025-04-20T20:02:17.285Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (23, 4, 4, 4, 14, '2025-04-22T10:55:30.829Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (27, 3, 4, 4, 21, '2025-05-03T21:44:53.548Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (32, 1, 4, 4, 21, '2025-05-03T21:55:03.409Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (39, 1, 22, 4, 21, '2025-05-04T22:44:29.868Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (40, 1, 22, 4, 21, '2025-05-04T22:44:43.250Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (43, 1, 4, 4, 17, '2025-05-04T23:37:08.299Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (45, 2, 5, 22, 12, '2025-05-05T00:59:55.944Z', 'comment', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (46, 1, 5, 4, 21, '2025-05-09T16:18:03.128Z', 'cast', NULL);
INSERT INTO awards (id, award_type_id, granted_by_user_id, receiving_user_id, resource_id, created_at, resource_type, message) VALUES (47, 1, 5, 4, 2, '2025-05-09T16:18:20.239Z', 'comment', NULL);

ALTER TABLE awards ENABLE TRIGGER ALL;
