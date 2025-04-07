-- Table: award_types
-- Rows: 4

ALTER TABLE award_types DISABLE TRIGGER ALL;
TRUNCATE TABLE award_types CASCADE;

INSERT INTO award_types (created_at, bass_coins_price, is_active, id, tier, name, description, icon_url) VALUES ('2025-04-02T02:32:49.822Z', 5, true, 1, 'bronze', 'Bronze Fish', 'A small token of appreciation', NULL);
INSERT INTO award_types (created_at, bass_coins_price, is_active, id, tier, name, description, icon_url) VALUES ('2025-04-02T02:32:49.822Z', 15, true, 2, 'silver', 'Silver Fish', 'An impressive contribution', NULL);
INSERT INTO award_types (created_at, bass_coins_price, is_active, id, tier, name, description, icon_url) VALUES ('2025-04-02T02:32:49.822Z', 50, true, 3, 'gold', 'Gold Fish', 'An exceptional post', NULL);
INSERT INTO award_types (created_at, bass_coins_price, is_active, id, tier, name, description, icon_url) VALUES ('2025-04-02T02:32:49.822Z', 100, true, 4, 'platinum', 'Platinum Bass', 'One of the best contributions on the site', NULL);

ALTER TABLE award_types ENABLE TRIGGER ALL;
