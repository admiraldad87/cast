-- Table: bass_coins_settings
-- Rows: 1

ALTER TABLE bass_coins_settings DISABLE TRIGGER ALL;
TRUNCATE TABLE bass_coins_settings CASCADE;

INSERT INTO bass_coins_settings (id, max_daily_earnings, default_feature_reward, reward_multiplier, updated_at, updated_by) VALUES (1, '10000.00', '1.00', '1.00', '2025-02-10T23:39:27.867Z', 4);

ALTER TABLE bass_coins_settings ENABLE TRIGGER ALL;
