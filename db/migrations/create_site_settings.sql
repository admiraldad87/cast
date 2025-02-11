
CREATE TABLE IF NOT EXISTS site_settings (
  id SERIAL PRIMARY KEY,
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  maintenance_message TEXT,
  registration_enabled BOOLEAN NOT NULL DEFAULT true,
  cache_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP,
  updated_by INTEGER REFERENCES users(id)
);

-- Insert default settings
INSERT INTO site_settings (
  maintenance_mode,
  maintenance_message,
  registration_enabled,
  cache_enabled
) VALUES (
  false,
  '',
  true,
  false
);
