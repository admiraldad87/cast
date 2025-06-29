-- Table: site_settings
-- Rows: 8

ALTER TABLE site_settings DISABLE TRIGGER ALL;
TRUNCATE TABLE site_settings CASCADE;

INSERT INTO site_settings (updated_by, maintenance_mode, id, registration_enabled, cache_enabled, created_at, updated_at, maintenance_message) VALUES (NULL, false, 2, true, false, '2025-02-15T00:18:01.275Z', NULL, NULL);
INSERT INTO site_settings (updated_by, maintenance_mode, id, registration_enabled, cache_enabled, created_at, updated_at, maintenance_message) VALUES (NULL, true, 3, true, false, '2025-02-15T13:47:46.122Z', NULL, NULL);
INSERT INTO site_settings (updated_by, maintenance_mode, id, registration_enabled, cache_enabled, created_at, updated_at, maintenance_message) VALUES (NULL, false, 4, true, false, '2025-02-15T13:48:12.333Z', NULL, NULL);
INSERT INTO site_settings (updated_by, maintenance_mode, id, registration_enabled, cache_enabled, created_at, updated_at, maintenance_message) VALUES (NULL, true, 5, true, false, '2025-02-16T17:47:19.675Z', NULL, NULL);
INSERT INTO site_settings (updated_by, maintenance_mode, id, registration_enabled, cache_enabled, created_at, updated_at, maintenance_message) VALUES (NULL, false, 6, true, false, '2025-02-16T17:47:45.391Z', NULL, NULL);
INSERT INTO site_settings (updated_by, maintenance_mode, id, registration_enabled, cache_enabled, created_at, updated_at, maintenance_message) VALUES (4, false, 1, true, false, '2025-02-11T21:39:52.305Z', '2025-02-14T20:15:40.062Z', 'Maintenance Message Test 2/11/2025 6:10PM');
INSERT INTO site_settings (updated_by, maintenance_mode, id, registration_enabled, cache_enabled, created_at, updated_at, maintenance_message) VALUES (NULL, true, 7, true, false, '2025-04-11T01:52:14.071Z', NULL, NULL);
INSERT INTO site_settings (updated_by, maintenance_mode, id, registration_enabled, cache_enabled, created_at, updated_at, maintenance_message) VALUES (NULL, false, 8, true, false, '2025-04-11T01:53:14.913Z', NULL, NULL);

ALTER TABLE site_settings ENABLE TRIGGER ALL;
