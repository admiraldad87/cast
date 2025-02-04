-- Database backup created on 2025-02-04 02:00:00
-- Schema and data backup

BEGIN;

-- First, drop existing tables if they exist (in reverse order of dependencies)
DROP TABLE IF EXISTS "user_collections" CASCADE;
DROP TABLE IF EXISTS "collection_items" CASCADE;
DROP TABLE IF EXISTS "collections" CASCADE;
DROP TABLE IF EXISTS "comments" CASCADE;
DROP TABLE IF EXISTS "casts" CASCADE;
DROP TABLE IF EXISTS "creeks" CASCADE;
DROP TABLE IF EXISTS "categories" CASCADE;
DROP TABLE IF EXISTS "counties" CASCADE;
DROP TABLE IF EXISTS "creators" CASCADE;
DROP TABLE IF EXISTS "menu_items" CASCADE;
DROP TABLE IF EXISTS "users" CASCADE;
DROP TABLE IF EXISTS "_prisma_migrations" CASCADE;

-- Now recreate the schema
CREATE TABLE IF NOT EXISTS "users" (
    "id" SERIAL PRIMARY KEY,
    "username" TEXT,
    "password" TEXT NOT NULL,
    "email" TEXT,
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "is_admin" BOOLEAN,
    "avatar_url" TEXT,
    "email_verified" BOOLEAN,
    "verification_token" TEXT,
    "password_reset_token" TEXT,
    "password_reset_expires" TIMESTAMP WITHOUT TIME ZONE
);

CREATE TABLE IF NOT EXISTS "categories" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "image_url" TEXT
);

CREATE TABLE IF NOT EXISTS "counties" (
    "id" SERIAL PRIMARY KEY,
    "state_code" TEXT,
    "state_name" TEXT,
    "county_code" TEXT,
    "county_name" TEXT
);

CREATE TABLE IF NOT EXISTS "creators" (
    "id" SERIAL PRIMARY KEY,
    "creator_channel_name" TEXT,
    "creator_channel_description" TEXT,
    "avatar_url" TEXT,
    "owner_id" INTEGER,
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "creator_channel_youtube" TEXT,
    "creator_channel_tiktok" TEXT,
    "creator_channel_instagram" TEXT,
    "creator_channel_facebook" TEXT,
    "creator_channel_x" TEXT
);

CREATE TABLE IF NOT EXISTS "menu_items" (
    "id" SERIAL PRIMARY KEY,
    "label" TEXT,
    "url" TEXT,
    "icon" TEXT,
    "permission_level" TEXT,
    "order" INTEGER,
    "active" BOOLEAN,
    "parent_id" INTEGER REFERENCES "menu_items"(id),
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "menu_type" TEXT
);

CREATE TABLE IF NOT EXISTS "creeks" (
    "id" SERIAL PRIMARY KEY,
    "usgs_id" TEXT,
    "name" TEXT,
    "description" TEXT,
    "county_id" INTEGER REFERENCES "counties"(id),
    "latitude" TEXT,
    "longitude" TEXT,
    "last_updated" TIMESTAMP WITHOUT TIME ZONE,
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,
    "active" BOOLEAN
);

CREATE TABLE IF NOT EXISTS "casts" (
    "id" SERIAL PRIMARY KEY,
    "title" TEXT,
    "url" TEXT,
    "description" TEXT,
    "thumbnail_url" TEXT,
    "creator_id" INTEGER REFERENCES "creators"(id),
    "user_id" INTEGER REFERENCES "users"(id),
    "category_id" INTEGER REFERENCES "categories"(id),
    "tags" TEXT[],
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "likes" INTEGER
);

CREATE TABLE IF NOT EXISTS "comments" (
    "id" SERIAL PRIMARY KEY,
    "content" TEXT NOT NULL,
    "user_id" INTEGER REFERENCES "users"(id),
    "cast_id" INTEGER REFERENCES "casts"(id),
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "collections" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "cover_url" TEXT,
    "user_id" INTEGER REFERENCES "users"(id),
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "collection_items" (
    "id" SERIAL PRIMARY KEY,
    "collection_id" INTEGER REFERENCES "collections"(id),
    "cast_id" INTEGER REFERENCES "casts"(id),
    "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Now backup the data using COPY statements
\COPY users TO 'backup_20250204_020000_users.csv' WITH (FORMAT CSV, HEADER);
\COPY categories TO 'backup_20250204_020000_categories.csv' WITH (FORMAT CSV, HEADER);
\COPY counties TO 'backup_20250204_020000_counties.csv' WITH (FORMAT CSV, HEADER);
\COPY creators TO 'backup_20250204_020000_creators.csv' WITH (FORMAT CSV, HEADER);
\COPY menu_items TO 'backup_20250204_020000_menu_items.csv' WITH (FORMAT CSV, HEADER);
\COPY creeks TO 'backup_20250204_020000_creeks.csv' WITH (FORMAT CSV, HEADER);
\COPY casts TO 'backup_20250204_020000_casts.csv' WITH (FORMAT CSV, HEADER);
\COPY comments TO 'backup_20250204_020000_comments.csv' WITH (FORMAT CSV, HEADER);
\COPY collections TO 'backup_20250204_020000_collections.csv' WITH (FORMAT CSV, HEADER);
\COPY collection_items TO 'backup_20250204_020000_collection_items.csv' WITH (FORMAT CSV, HEADER);

COMMIT;