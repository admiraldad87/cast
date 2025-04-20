
ALTER TABLE casts ADD COLUMN secondary_url TEXT;
CREATE INDEX idx_casts_secondary_url ON casts(secondary_url);
