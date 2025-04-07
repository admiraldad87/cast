-- Table: bass_coins_feature_rewards
-- Rows: 4

ALTER TABLE bass_coins_feature_rewards DISABLE TRIGGER ALL;
TRUNCATE TABLE bass_coins_feature_rewards CASCADE;

INSERT INTO bass_coins_feature_rewards (id, feature_id, reward_amount, is_active, cooldown_minutes, updated_at) VALUES (2, 7, '1000.00', true, 0, '2025-02-16T04:51:27.100Z');
INSERT INTO bass_coins_feature_rewards (id, feature_id, reward_amount, is_active, cooldown_minutes, updated_at) VALUES (1, 2, '1000.00', true, 0, '2025-02-16T04:51:36.083Z');
INSERT INTO bass_coins_feature_rewards (id, feature_id, reward_amount, is_active, cooldown_minutes, updated_at) VALUES (3, 41, '1.00', true, 60, '2025-04-02T02:33:31.763Z');
INSERT INTO bass_coins_feature_rewards (id, feature_id, reward_amount, is_active, cooldown_minutes, updated_at) VALUES (4, 39, '2.00', true, 120, '2025-04-02T02:33:31.763Z');

ALTER TABLE bass_coins_feature_rewards ENABLE TRIGGER ALL;
