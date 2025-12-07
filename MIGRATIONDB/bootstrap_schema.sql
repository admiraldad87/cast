-- Bootstrap schema for MIGRATIONDB imports
-- Creates tables with the columns used in the MIGRATIONDB/*.sql data files.

-- site_settings
CREATE TABLE IF NOT EXISTS site_settings (
    updated_by           integer,
    maintenance_mode     boolean NOT NULL DEFAULT false,
    id                   integer PRIMARY KEY,
    registration_enabled boolean NOT NULL DEFAULT true,
    cache_enabled        boolean NOT NULL DEFAULT false,
    created_at           timestamptz,
    updated_at           timestamptz,
    maintenance_message  text
);

-- statistics
CREATE TABLE IF NOT EXISTS statistics (
    id                integer PRIMARY KEY,
    date              date,
    total_casts       integer,
    total_creators    integer,
    total_collections integer,
    total_users       integer,
    total_comments    integer,
    total_likes       integer,
    active_users      integer,
    top_categories    jsonb,
    created_at        timestamptz
);

-- permissions
CREATE TABLE IF NOT EXISTS permissions (
    id                 integer PRIMARY KEY,
    monthly_limit      integer,
    cooldown_minutes   integer,
    daily_limit        integer,
    weekly_limit       integer,
    resource_id        integer,
    admin_access       boolean,
    creator_access     boolean,
    user_access        boolean,
    guest_access       boolean,
    created_at         timestamptz,
    updated_at         timestamptz,
    bass_coins_enabled boolean,
    default_reward     numeric,
    min_reward         numeric,
    max_reward         numeric,
    name               text,
    description        text,
    type               text,
    resource_type      text
);

-- page_permissions
CREATE TABLE IF NOT EXISTS page_permissions (
    id             integer PRIMARY KEY,
    page_id        integer,
    admin_access   boolean,
    creator_access boolean,
    user_access    boolean,
    guest_access   boolean,
    created_at     timestamptz,
    updated_at     timestamptz
);

-- menu_items
CREATE TABLE IF NOT EXISTS menu_items (
    id               integer PRIMARY KEY,
    "order"          integer,
    active           boolean,
    parent_id        integer,
    created_at       timestamptz,
    updated_at       timestamptz,
    label            text,
    url              text,
    icon             text,
    permission_level text,
    menu_type        text
);

-- categories
CREATE TABLE IF NOT EXISTS categories (
    id          integer PRIMARY KEY,
    created_at  timestamptz,
    name        text,
    description text,
    image_url   text
);

-- counties (minimal for existing creeks/counties data; actual app may have more)
CREATE TABLE IF NOT EXISTS counties (
    id         uuid PRIMARY KEY,
    state_code text,
    name       text
);

-- creeks (minimal)
CREATE TABLE IF NOT EXISTS creeks (
    id         uuid PRIMARY KEY,
    usgs_id    text,
    name       text,
    state_code text
);

-- users (from users.sql structure assumption)
CREATE TABLE IF NOT EXISTS users (
    id         uuid PRIMARY KEY,
    username   text UNIQUE,
    email      text,
    password   text,
    is_admin   boolean DEFAULT false,
    created_at timestamptz DEFAULT now()
);

-- creators
CREATE TABLE IF NOT EXISTS creators (
    id         uuid PRIMARY KEY,
    user_id    uuid,
    name       text,
    created_at timestamptz DEFAULT now()
);

-- creator_followers
CREATE TABLE IF NOT EXISTS creator_followers (
    id          uuid PRIMARY KEY,
    creator_id  uuid,
    user_id     uuid,
    created_at  timestamptz DEFAULT now()
);

-- creator_verification_requests
CREATE TABLE IF NOT EXISTS creator_verification_requests (
    id          uuid PRIMARY KEY,
    creator_id  uuid,
    status      text,
    created_at  timestamptz DEFAULT now()
);

-- casts (based on casts.sql columns)
CREATE TABLE IF NOT EXISTS casts (
    id             integer PRIMARY KEY,
    category_id    integer,
    created_at     timestamptz,
    likes          integer,
    views          integer,
    click_throughs integer,
    award_count    integer,
    creator_id     integer,
    user_id        integer,
    title          text,
    url            text,
    description    text,
    thumbnail_url  text,
    secondary_url  text,
    tags           text
);

-- collections
CREATE TABLE IF NOT EXISTS collections (
    id          integer PRIMARY KEY,
    is_public   boolean,
    created_at  timestamptz,
    updated_at  timestamptz,
    user_id     integer,
    name        text,
    description text,
    cover_url   text
);

-- collection_items
CREATE TABLE IF NOT EXISTS collection_items (
    id            integer PRIMARY KEY,
    collection_id integer,
    cast_id       integer,
    created_at    timestamptz
);

-- collection_follows
CREATE TABLE IF NOT EXISTS collection_follows (
    id            integer PRIMARY KEY,
    user_id       integer,
    collection_id integer,
    created_at    timestamptz
);

-- comments
CREATE TABLE IF NOT EXISTS comments (
    id         integer PRIMARY KEY,
    cast_id    integer,
    user_id    integer,
    content    text,
    created_at timestamptz
);

-- comment_votes
CREATE TABLE IF NOT EXISTS comment_votes (
    id         integer PRIMARY KEY,
    comment_id integer,
    user_id    integer,
    value      integer,
    created_at timestamptz
);

-- blogs
CREATE TABLE IF NOT EXISTS blogs (
    id         integer PRIMARY KEY,
    creator_id integer,
    title      text,
    content    text,
    created_at timestamptz
);

-- blog_categories
CREATE TABLE IF NOT EXISTS blog_categories (
    id          integer PRIMARY KEY,
    blog_id     integer,
    category_id integer
);

-- award_types
CREATE TABLE IF NOT EXISTS award_types (
    id    integer PRIMARY KEY,
    name  text,
    value integer
);

-- awards
CREATE TABLE IF NOT EXISTS awards (
    id            integer PRIMARY KEY,
    award_type_id integer,
    user_id       integer,
    created_at    timestamptz
);

-- bass_coins_settings
CREATE TABLE IF NOT EXISTS bass_coins_settings (
    id    integer PRIMARY KEY,
    key   text UNIQUE,
    value text
);

-- bass_coins_balance
CREATE TABLE IF NOT EXISTS bass_coins_balance (
    id      integer PRIMARY KEY,
    user_id integer,
    balance integer
);

-- bass_coins_feature_rewards
CREATE TABLE IF NOT EXISTS bass_coins_feature_rewards (
    id         integer PRIMARY KEY,
    user_id    integer,
    amount     integer,
    created_at timestamptz
);

-- bass_coins_transactions
CREATE TABLE IF NOT EXISTS bass_coins_transactions (
    id         integer PRIMARY KEY,
    user_id    integer,
    amount     integer,
    type       text,
    created_at timestamptz
);

-- notifications
CREATE TABLE IF NOT EXISTS notifications (
    id         integer PRIMARY KEY,
    user_id    integer,
    body       text,
    is_read    boolean DEFAULT false,
    created_at timestamptz
);
