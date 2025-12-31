import pg from 'pg';

const { Pool } = pg;

async function createLureTables() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is not set.');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: databaseUrl,
  });

  try {
    const client = await pool.connect();

    try {
      console.log('Checking existing lure tables...');

      // Check which tables exist
      const result = await client.query(`
        SELECT tablename FROM pg_tables
        WHERE schemaname = 'public' AND tablename LIKE 'lure%'
      `);

      const existingTables = result.rows.map(row => row.tablename);
      console.log('Existing tables:', existingTables);

      // Define the SQL statements with IF NOT EXISTS
      const statements = [
        // Enums
        `CREATE TYPE IF NOT EXISTS lure_type AS ENUM (
          'spinnerbait', 'crankbait', 'jig', 'topwater', 'soft_plastic', 'swimbait',
          'spoon', 'inline_spinner', 'buzzbait', 'chatterbait', 'frog', 'popper',
          'jerkbait', 'tube', 'worm', 'grub', 'other'
        );`,

        `CREATE TYPE IF NOT EXISTS water_type AS ENUM ('freshwater', 'saltwater', 'brackish');`,
        `CREATE TYPE IF NOT EXISTS depth_range AS ENUM ('surface', 'shallow', 'medium', 'deep', 'all_depths');`,
        `CREATE TYPE IF NOT EXISTS season AS ENUM ('spring', 'summer', 'fall', 'winter', 'all_season');`,
        `CREATE TYPE IF NOT EXISTS source_status AS ENUM ('active', 'inactive', 'error', 'rate_limited');`,

        // Tables
        `CREATE TABLE IF NOT EXISTS lure_sources (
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
        );`,

        `CREATE TABLE IF NOT EXISTS lures (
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
        );`,

        `CREATE TABLE IF NOT EXISTS lure_prices (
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
        );`,

        `CREATE TABLE IF NOT EXISTS lure_price_history (
          id SERIAL PRIMARY KEY,
          lure_id INTEGER NOT NULL REFERENCES lures(id),
          source_id INTEGER NOT NULL REFERENCES lure_sources(id),
          price DECIMAL(10,2) NOT NULL,
          currency TEXT DEFAULT 'USD' NOT NULL,
          price_change DECIMAL(10,2),
          percentage_change DECIMAL(5,2),
          is_in_stock BOOLEAN DEFAULT true NOT NULL,
          recorded_at TIMESTAMP DEFAULT NOW() NOT NULL
        );`,

        `CREATE TABLE IF NOT EXISTS lure_reviews (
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
        );`,

        `CREATE TABLE IF NOT EXISTS source_api_logs (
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
        );`,

        `CREATE TABLE IF NOT EXISTS lure_price_alerts (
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
        );`
      ];

      console.log('Creating missing lure tables and enums...');
      await client.query('BEGIN');

      for (const statement of statements) {
        try {
          await client.query(statement);
          console.log('✓ Executed successfully');
        } catch (error) {
          console.log('⚠ Statement failed (might already exist):', error.message.substring(0, 100));
        }
      }

      await client.query('COMMIT');
      console.log('Lure tables creation completed!');

      // Check final state
      const finalResult = await client.query(`
        SELECT tablename FROM pg_tables
        WHERE schemaname = 'public' AND tablename LIKE 'lure%'
        ORDER BY tablename
      `);

      console.log('Final lure tables:', finalResult.rows.map(row => row.tablename));

    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

createLureTables().catch(console.error);