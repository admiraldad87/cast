-- Table: notifications
-- Rows: 16

ALTER TABLE notifications DISABLE TRIGGER ALL;
TRUNCATE TABLE notifications CASCADE;

INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":30,"awardTypeId":3}', '2025-04-10T15:42:11.184Z', 17, 22, false, '🏆 You received a Gold Fish award on your cast and earned 30 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":60,"awardTypeId":4}', '2025-04-10T17:39:38.343Z', 17, 23, false, '🏆 You received a Platinum Bass award on your cast and earned 60 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":30,"awardTypeId":3}', '2025-04-10T19:48:49.290Z', 17, 24, false, '🏆 You received a Gold Fish award on your cast and earned 30 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"followerId":4,"followerUsername":"admin","followerAvatarUrl":"/uploads/9b86a7a9a924bb711d7dfcb2b4c07e57.jpg"}', '2025-04-09T22:40:25.116Z', 16, 16, true, 'admin started following you', 'creator_follow');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"followerId":17,"followerUsername":"Matts Fishin Mission","followerAvatarUrl":null}', '2025-04-10T00:56:35.395Z', 16, 20, true, 'Matts Fishin Mission started following you', 'creator_follow');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"followerId":4,"followerUsername":"admin","followerAvatarUrl":"/uploads/9b86a7a9a924bb711d7dfcb2b4c07e57.jpg"}', '2025-04-10T15:40:33.290Z', 16, 21, true, 'admin started following you', 'creator_follow');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"followerId":4,"followerUsername":"admin","followerAvatarUrl":"/uploads/9b86a7a9a924bb711d7dfcb2b4c07e57.jpg"}', '2025-04-10T21:46:54.045Z', 16, 25, true, 'admin started following you', 'creator_follow');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"followerId":16,"followerUsername":"CopleyintheCreek ","followerAvatarUrl":null}', '2025-04-10T22:45:22.909Z', 17, 28, false, 'CopleyintheCreek  started following you', 'creator_follow');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":60,"awardTypeId":4}', '2025-04-10T21:47:24.324Z', 18, 26, true, '🏆 You received a Platinum Bass award on your cast and earned 60 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"followerId":16,"followerUsername":"CopleyintheCreek ","followerAvatarUrl":null}', '2025-04-10T22:45:16.265Z', 18, 27, true, 'CopleyintheCreek  started following you', 'creator_follow');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":9,"awardTypeId":2}', '2025-04-14T01:36:51.236Z', 17, 31, false, '🏆 You received a Silver Fish award on your cast and earned 9 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":3,"awardTypeId":1}', '2025-04-11T01:59:00.335Z', 18, 30, true, '🏆 You received a Bronze Fish award on your cast and earned 3 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":60,"awardTypeId":4}', '2025-04-20T20:02:10.002Z', 18, 32, true, '🏆 You received a Platinum Bass award on your cast and earned 60 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":30,"awardTypeId":3}', '2025-04-20T20:02:17.285Z', 18, 33, true, '🏆 You received a Gold Fish award on your cast and earned 30 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":60,"awardTypeId":4}', '2025-04-22T10:55:30.829Z', 18, 34, true, '🏆 You received a Platinum Bass award on your cast and earned 60 Bass Coins!', 'bass_coins');
INSERT INTO notifications (metadata, created_at, user_id, id, is_read, message, type) VALUES ('{"awardAmount":9,"awardTypeId":2}', '2025-05-05T00:59:55.944Z', 22, 57, true, '🏆 You received a Silver Fish award on your comment and earned 9 Bass Coins!', 'bass_coins');

ALTER TABLE notifications ENABLE TRIGGER ALL;
