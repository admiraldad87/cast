-- Table: page_permissions
-- Rows: 14

ALTER TABLE page_permissions DISABLE TRIGGER ALL;
TRUNCATE TABLE page_permissions CASCADE;

INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (1, 2, true, false, false, true, '2025-02-15T22:30:25.026Z', '2025-02-15T22:30:25.026Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (2, 3, true, false, false, true, '2025-02-15T22:30:25.129Z', '2025-02-15T22:30:25.129Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (3, 4, true, false, false, true, '2025-02-15T22:30:25.228Z', '2025-02-15T22:30:25.228Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (4, 5, true, false, false, true, '2025-02-15T22:30:25.328Z', '2025-02-15T22:30:25.328Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (5, 6, true, false, false, true, '2025-02-15T22:30:25.425Z', '2025-02-15T22:30:25.425Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (6, 7, true, false, false, true, '2025-02-15T22:30:25.523Z', '2025-02-15T22:30:25.523Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (7, 8, true, false, false, true, '2025-02-15T22:30:25.625Z', '2025-02-15T22:30:25.625Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (8, 9, true, false, false, true, '2025-02-15T22:30:25.722Z', '2025-02-15T22:30:25.722Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (9, 10, true, false, false, true, '2025-02-15T22:30:25.825Z', '2025-02-15T22:30:25.825Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (10, 11, true, false, false, true, '2025-02-15T22:30:25.923Z', '2025-02-15T22:30:25.923Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (11, 12, true, false, false, true, '2025-02-15T22:30:26.025Z', '2025-02-15T22:30:26.025Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (12, 13, true, false, false, true, '2025-02-15T23:08:11.850Z', '2025-02-15T23:08:11.850Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (13, 14, true, false, false, true, '2025-02-15T23:15:38.730Z', '2025-02-15T23:15:38.730Z');
INSERT INTO page_permissions (id, page_id, admin_access, creator_access, user_access, guest_access, created_at, updated_at) VALUES (14, 15, true, false, false, true, '2025-02-15T23:29:07.081Z', '2025-02-15T23:29:07.081Z');

ALTER TABLE page_permissions ENABLE TRIGGER ALL;
