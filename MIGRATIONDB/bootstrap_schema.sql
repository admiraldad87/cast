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
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE IF NOT EXISTS users (
    id                                integer PRIMARY KEY,
    youtube_token_expiry              timestamptz,
    created_at                        timestamptz,
    tiktok_verified                   boolean,
    password_reset_expires            timestamptz,
    phone_verified                    boolean,
    tiktok_token_expiry               timestamptz,
    theme_id                          integer,
    first_collection_bonus_received   integer,
    onboarding_completed              boolean,
    exclude_from_leaderboard          boolean,
    updated_at                        timestamptz,
    email_verified                    boolean,
    is_admin                          boolean,
    youtube_refresh_token             text,
    tiktok_profile_url                text,
    phone_number                      text,
    memos                             text,
    google_id                         text,
    google_profile_url                text,
    role                              text,
    facebook_id                       text,
    facebook_profile_url              text,
    username                          text UNIQUE,
    password                          text,
    email                             text,
    avatar_url                        text,
    verification_token                text,
    password_reset_token              text,
    tiktok_id                         text,
    tiktok_username                   text,
    tiktok_access_token               text,
    tiktok_refresh_token              text,
    youtube_id                        text,
    youtube_username                  text,
    youtube_access_token              text
);

-- creators (from creators.sql structure)
DROP TABLE IF EXISTS creators CASCADE;

CREATE TABLE IF NOT EXISTS creators (
    updated_at                   timestamptz,
    content_quality_score        integer,
    last_review_date             timestamptz,
    reviewed_by                  integer,
    verified                     boolean,
    verification_date            timestamptz,
    verified_by                  integer,
    tiktok_verified              boolean,
    youtube_verified             boolean,
    instagram_verified           boolean,
    facebook_verified            boolean,
    level_id                     integer,
    id                           integer PRIMARY KEY,
    user_id                      integer,
    created_at                   timestamptz,
    creator_type                 text,
    followers                    integer,
    internal_rating              integer,
    creator_channel_name         text,
    creator_channel_description  text,
    avatar_url                   text,
    admin_notes                  text,
    creator_channel_location     text,
    creator_channel_youtube      text,
    creator_channel_tiktok       text,
    creator_channel_instagram    text,
    creator_channel_facebook     text,
    creator_channel_x            text,
    creator_channel_website      text,
    username                     text
);

-- creator_followers (from creator_followers.sql structure)
DROP TABLE IF EXISTS creator_followers CASCADE;

CREATE TABLE IF NOT EXISTS creator_followers (
    id          integer PRIMARY KEY,
    creator_id  integer,
    follower_id integer,
    created_at  timestamptz
);

-- creator_verification_requests
CREATE TABLE IF NOT EXISTS creator_verification_requests (
    id          uuid PRIMARY KEY,
    creator_id  uuid,
    status      text,
    created_at  timestamptz DEFAULT now()
);

-- casts (from casts.sql structure)
DROP TABLE IF EXISTS casts CASCADE;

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
