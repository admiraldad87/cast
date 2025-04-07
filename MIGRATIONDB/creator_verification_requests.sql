-- Table: creator_verification_requests
-- Rows: 2

ALTER TABLE creator_verification_requests DISABLE TRIGGER ALL;
TRUNCATE TABLE creator_verification_requests CASCADE;

INSERT INTO creator_verification_requests (id, user_id, creator_id, verification_data, deleted, admin_approved_by, admin_approved_at, admin_rejected_by, admin_rejected_at, social_media_links, verified_at, rejected_at, created_at, updated_at, expired_at, geo_location, attempt_count, last_attempt_at, verification_code, status, ip_address, admin_notes, user_agent, failure_reason) VALUES (1, 5, 1, '{}', false, NULL, NULL, NULL, NULL, '{"tiktok":"https://www.tiktok.com/@fishnrepeatofficial"}', '2025-03-31T23:29:10.626Z', NULL, '2025-03-31T23:17:00.891Z', '2025-03-31T23:17:00.891Z', NULL, '{}', 0, NULL, 'FSVC-D7288A79', 'approved', NULL, 'Automatically verified through TikTok profile', NULL, NULL);
INSERT INTO creator_verification_requests (id, user_id, creator_id, verification_data, deleted, admin_approved_by, admin_approved_at, admin_rejected_by, admin_rejected_at, social_media_links, verified_at, rejected_at, created_at, updated_at, expired_at, geo_location, attempt_count, last_attempt_at, verification_code, status, ip_address, admin_notes, user_agent, failure_reason) VALUES (2, 5, 1, '{}', false, NULL, NULL, NULL, NULL, '{"tiktok":"https://www.tiktok.com/@fishnrepeatofficial"}', '2025-04-01T01:52:59.970Z', NULL, '2025-04-01T01:26:13.961Z', '2025-04-01T01:52:59.970Z', '2025-04-11T01:26:13.961Z', '{"region":"OH","country":"United States"}', 0, NULL, 'FSVC-a1b2c3d4', 'approved', '192.168.1.1', 'Test verification request for demonstration

TikTok verification checked on 3/31/2025, 9:52:53 PM:
Verification code "FSVC-a1b2c3d4" found in TikTok profile @fishnrepeatofficial', 'Mozilla/5.0 (Test UserAgent)', NULL);

ALTER TABLE creator_verification_requests ENABLE TRIGGER ALL;
