-- Table: notifications
-- Rows: 1

ALTER TABLE notifications DISABLE TRIGGER ALL;
TRUNCATE TABLE notifications CASCADE;

INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"collectionId":1,"followerUsername":"admin","followerAvatarUrl":"/uploads/9b86a7a9a924bb711d7dfcb2b4c07e57.jpg"}', '2025-02-16T19:17:26.947Z', 5, 2, true, 'admin started following your collection "test test "', 'collection_follow');

ALTER TABLE notifications ENABLE TRIGGER ALL;
