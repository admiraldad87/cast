-- Table: bass_coins_transactions
-- Rows: 4

ALTER TABLE bass_coins_transactions DISABLE TRIGGER ALL;
TRUNCATE TABLE bass_coins_transactions CASCADE;

INSERT INTO bass_coins_transactions (id, user_id, amount, feature_id, granted_by, created_at, description, transaction_type) VALUES (3, 4, '100.00', NULL, NULL, '2025-02-11T04:34:07.988Z', 'Created new cast', 'earned');
INSERT INTO bass_coins_transactions (id, user_id, amount, feature_id, granted_by, created_at, description, transaction_type) VALUES (4, 4, '100.00', 2, NULL, '2025-02-11T05:05:16.792Z', 'Created new cast', 'earned');
INSERT INTO bass_coins_transactions (id, user_id, amount, feature_id, granted_by, created_at, description, transaction_type) VALUES (5, 4, '1000.00', 2, NULL, '2025-02-16T04:53:06.677Z', 'Created new cast', 'earned');
INSERT INTO bass_coins_transactions (id, user_id, amount, feature_id, granted_by, created_at, description, transaction_type) VALUES (71, 4, '1000.00', 2, NULL, '2025-03-23T10:24:22.641Z', 'Created new cast', 'earned');

ALTER TABLE bass_coins_transactions ENABLE TRIGGER ALL;
