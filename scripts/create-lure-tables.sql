-- Create lure system enums
CREATE TYPE lure_type AS ENUM (
  'spinnerbait',
  'crankbait',
  'jig',
  'topwater',
  'soft_plastic',
  'swimbait',
  'spoon',
  'inline_spinner',
  'buzzbait',
  'chatterbait',
  'frog',
  'popper',
  'jerkbait',
  'tube',
  'worm',
  'grub',
  'other'
);

CREATE TYPE water_type AS ENUM (
  'freshwater',
  'saltwater',
  'brackish'
);

CREATE TYPE depth_range AS ENUM (
  'surface',
  'shallow',
  'medium',
  'deep',
  'all_depths'
);

CREATE TYPE season AS ENUM (
  'spring',
  'summer',
  'fall',
  'winter',
  'all_season'
);

CREATE TYPE source_status AS ENUM (
  'active',
  'inactive',
  'error',
  'rate_limited'
);

-- Create lure_sources table
CREATE TABLE lure_sources (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  base_url TEXT NOT NULL,
  api_key TEXT,
  api_secret TEXT,
  status source_status DEFAULT 'active' NOT NULL,
  last_sync TIMESTAMP,
  success_rate DECIMAL(5,2) DEFAULT 0,
  total_requests INTEGER DEFAULT 0 NOT NULL,
  successful_requests INTEGER DEFAULT 0 NOT NULL,
  rate_limit INTEGER DEFAULT 100 NOT NULL,
  is_enabled BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create lures table
CREATE TABLE lures (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  type lure_type NOT NULL,
  description TEXT,
  image_url TEXT,
  weight DECIMAL(5,2),
  length DECIMAL(5,2),
  colors TEXT[],
  water_type water_type[],
  depth_range depth_range[],
  best_seasons season[],
  target_species TEXT[],
  retrieval_tips TEXT,
  best_conditions TEXT,
  effectiveness_rating DECIMAL(3,2),
  source_id INTEGER REFERENCES lure_sources(id),
  external_id TEXT,
  source_url TEXT,
  is_verified BOOLEAN DEFAULT false NOT NULL,
  is_user_submitted BOOLEAN DEFAULT false NOT NULL,
  submitted_by_user_id INTEGER,
  moderation_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create lure_prices table
CREATE TABLE lure_prices (
  id SERIAL PRIMARY KEY,
  lure_id INTEGER NOT NULL REFERENCES lures(id),
  source_id INTEGER NOT NULL REFERENCES lure_sources(id),
  price DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD' NOT NULL,
  is_in_stock BOOLEAN DEFAULT true NOT NULL,
  stock_quantity INTEGER,
  product_url TEXT,
  last_checked TIMESTAMP DEFAULT NOW() NOT NULL,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create lure_price_history table
CREATE TABLE lure_price_history (
  id SERIAL PRIMARY KEY,
  lure_id INTEGER NOT NULL REFERENCES lures(id),
  source_id INTEGER NOT NULL REFERENCES lure_sources(id),
  price DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD' NOT NULL,
  price_change DECIMAL(10,2),
  percentage_change DECIMAL(5,2),
  is_in_stock BOOLEAN DEFAULT true NOT NULL,
  recorded_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create lure_reviews table
CREATE TABLE lure_reviews (
  id SERIAL PRIMARY KEY,
  lure_id INTEGER NOT NULL REFERENCES lures(id),
  user_id INTEGER NOT NULL,
  rating DECIMAL(3,2) NOT NULL,
  review_text TEXT,
  pros TEXT[],
  cons TEXT[],
  best_for TEXT,
  is_verified_purchase BOOLEAN DEFAULT false NOT NULL,
  helpful_votes INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create source_api_logs table
CREATE TABLE source_api_logs (
  id SERIAL PRIMARY KEY,
  source_id INTEGER REFERENCES lure_sources(id),
  endpoint TEXT NOT NULL,
  method TEXT DEFAULT 'GET' NOT NULL,
  request_data JSONB,
  response_data JSONB,
  status_code INTEGER,
  error_message TEXT,
  response_time_ms INTEGER,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create lure_price_alerts table
CREATE TABLE lure_price_alerts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  lure_id INTEGER NOT NULL REFERENCES lures(id),
  target_price DECIMAL(10,2) NOT NULL,
  alert_type TEXT CHECK (alert_type IN ('above', 'below')) DEFAULT 'below' NOT NULL,
  is_active BOOLEAN DEFAULT true NOT NULL,
  notification_sent BOOLEAN DEFAULT false NOT NULL,
  last_checked TIMESTAMP DEFAULT NOW() NOT NULL,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);