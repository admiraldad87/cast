
# OurCasts Database Structure

## Overview
This document outlines the complete database schema for the OurCasts fishing social media platform. The application uses PostgreSQL with Drizzle ORM.

## Core Tables

### Users (`users`)
Primary user accounts and authentication
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    email_verified BOOLEAN DEFAULT FALSE,
    verification_token VARCHAR(255),
    is_admin BOOLEAN DEFAULT FALSE,
    exclude_from_leaderboard BOOLEAN DEFAULT FALSE,
    first_collection_bonus_received BOOLEAN DEFAULT FALSE,
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Creators (`creators`)
Content creator profiles and channels
```sql
CREATE TABLE creators (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    creator_channel_name VARCHAR(255) NOT NULL,
    creator_channel_description TEXT,
    username VARCHAR(255) UNIQUE,
    avatar_url TEXT,
    creator_type VARCHAR(50) DEFAULT 'mixed', -- 'bass', 'cat', 'pan', 'mixed'
    creator_channel_youtube VARCHAR(255),
    creator_channel_tiktok VARCHAR(255),
    creator_channel_instagram VARCHAR(255),
    creator_channel_facebook VARCHAR(255),
    creator_channel_x VARCHAR(255),
    followers INTEGER DEFAULT 0,
    verified BOOLEAN DEFAULT FALSE,
    verification_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Categories (`categories`)
Content categorization system
```sql
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7), -- Hex color code
    icon VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Casts (`casts`)
Main content posts (videos, tutorials, etc.)
```sql
CREATE TABLE casts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    url TEXT NOT NULL UNIQUE,
    thumbnail_url TEXT,
    user_id INTEGER REFERENCES users(id),
    creator_id INTEGER REFERENCES creators(id),
    category_id INTEGER REFERENCES categories(id),
    likes INTEGER DEFAULT 0,
    shares INTEGER DEFAULT 0,
    views INTEGER DEFAULT 0,
    click_throughs INTEGER DEFAULT 0,
    tags TEXT[],
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Comments (`comments`)
User comments on casts
```sql
CREATE TABLE comments (
    id SERIAL PRIMARY KEY,
    content TEXT NOT NULL,
    user_id INTEGER REFERENCES users(id),
    cast_id INTEGER REFERENCES casts(id),
    parent_id INTEGER REFERENCES comments(id),
    is_edited BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Collections (`collections`)
User-curated content collections
```sql
CREATE TABLE collections (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    user_id INTEGER REFERENCES users(id),
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Collection Items (`collection_items`)
Items within collections
```sql
CREATE TABLE collection_items (
    id SERIAL PRIMARY KEY,
    collection_id INTEGER REFERENCES collections(id),
    cast_id INTEGER REFERENCES casts(id),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(collection_id, cast_id)
);
```

## Social Features

### Creator Followers (`creator_followers`)
Creator following relationships
```sql
CREATE TABLE creator_followers (
    id SERIAL PRIMARY KEY,
    creator_id INTEGER REFERENCES creators(id),
    follower_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(creator_id, follower_id)
);
```

### User Cast Likes (`user_cast_likes`)
Cast like relationships
```sql
CREATE TABLE user_cast_likes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    cast_id INTEGER REFERENCES casts(id),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, cast_id)
);
```

### Collection Follows (`collection_follows`)
Collection following relationships
```sql
CREATE TABLE collection_follows (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    collection_id INTEGER REFERENCES collections(id),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, collection_id)
);
```

### Comment Votes (`comment_votes`)
Comment voting system
```sql
CREATE TABLE comment_votes (
    id SERIAL PRIMARY KEY,
    comment_id INTEGER REFERENCES comments(id),
    user_id INTEGER REFERENCES users(id),
    vote_type VARCHAR(10) CHECK (vote_type IN ('upvote', 'downvote')),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(comment_id, user_id)
);
```

## Bass Coins Economy

### Bass Coins Transactions (`bass_coins_transactions`)
Virtual currency transaction log
```sql
CREATE TABLE bass_coins_transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    amount DECIMAL(10,2) NOT NULL,
    transaction_type VARCHAR(20) CHECK (transaction_type IN ('earned', 'spent', 'awarded')),
    description TEXT,
    feature_id INTEGER REFERENCES permissions(id),
    awarded_by_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Bass Coins Leaderboard (`bass_coins_leaderboard`)
Cached leaderboard data
```sql
CREATE TABLE bass_coins_leaderboard (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) UNIQUE,
    total_earned DECIMAL(10,2) DEFAULT 0,
    current_balance DECIMAL(10,2) DEFAULT 0,
    total_spent DECIMAL(10,2) DEFAULT 0,
    streak INTEGER DEFAULT 0,
    last_updated TIMESTAMP DEFAULT NOW()
);
```

### Bass Coins Achievements (`bass_coins_achievements`)
Achievement definitions
```sql
CREATE TABLE bass_coins_achievements (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    icon VARCHAR(255),
    requirement_type VARCHAR(50),
    requirement_value INTEGER,
    reward_amount DECIMAL(10,2),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### User Achievements (`user_achievements`)
User achievement progress
```sql
CREATE TABLE user_achievements (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    achievement_id INTEGER REFERENCES bass_coins_achievements(id),
    earned_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, achievement_id)
);
```

## Creek/Fishing Data

### Counties (`counties`)
Geographic county data
```sql
CREATE TABLE counties (
    id SERIAL PRIMARY KEY,
    county_name VARCHAR(255),
    state_name VARCHAR(255),
    state_code VARCHAR(2),
    county_code VARCHAR(10),
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Creeks (`creeks`)
USGS creek/river monitoring data
```sql
CREATE TABLE creeks (
    id SERIAL PRIMARY KEY,
    usgs_id VARCHAR(20) UNIQUE,
    name VARCHAR(255),
    description TEXT,
    latitude VARCHAR(20),
    longitude VARCHAR(20),
    county_id INTEGER REFERENCES counties(id),
    county_code VARCHAR(10),
    last_read_time TIMESTAMP,
    last_read_height DECIMAL(10,3),
    last_read_discharge DECIMAL(15,3),
    baseline_height DECIMAL(10,3),
    baseline_discharge DECIMAL(15,3),
    baseline_calculated_at TIMESTAMP,
    active BOOLEAN DEFAULT TRUE,
    metadata JSONB,
    last_updated TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Creek Favorites (`creek_favorites`)
User favorite creeks
```sql
CREATE TABLE creek_favorites (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    creek_id INTEGER REFERENCES creeks(id),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, creek_id)
);
```

## Permission System

### Permissions (`permissions`)
Feature and page permissions
```sql
CREATE TABLE permissions (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    type VARCHAR(20) CHECK (type IN ('page', 'feature')),
    admin_access BOOLEAN DEFAULT TRUE,
    creator_access BOOLEAN DEFAULT FALSE,
    user_access BOOLEAN DEFAULT FALSE,
    guest_access BOOLEAN DEFAULT FALSE,
    bass_coins_enabled BOOLEAN DEFAULT FALSE,
    default_reward DECIMAL(10,2),
    min_reward DECIMAL(10,2),
    max_reward DECIMAL(10,2),
    cooldown_minutes INTEGER DEFAULT 0,
    daily_limit INTEGER DEFAULT 0,
    weekly_limit INTEGER DEFAULT 0,
    monthly_limit INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Bass Coins Feature Rewards (`bass_coins_feature_rewards`)
Feature-specific reward configurations
```sql
CREATE TABLE bass_coins_feature_rewards (
    id SERIAL PRIMARY KEY,
    feature_id INTEGER REFERENCES permissions(id),
    reward_amount DECIMAL(10,2) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    cooldown_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

## Content Management

### Menu Items (`menu_items`)
Dynamic navigation menu system
```sql
CREATE TABLE menu_items (
    id SERIAL PRIMARY KEY,
    label VARCHAR(255) NOT NULL,
    url VARCHAR(255) NOT NULL,
    icon VARCHAR(255),
    menu_type VARCHAR(50) DEFAULT 'main',
    permission_level VARCHAR(20) DEFAULT 'guest',
    order_index INTEGER DEFAULT 0,
    active BOOLEAN DEFAULT TRUE,
    parent_id INTEGER REFERENCES menu_items(id),
    created_at TIMESTAMP DEFAULT NOW()
);
```

### FAQs (`faqs`)
Frequently Asked Questions
```sql
CREATE TABLE faqs (
    id SERIAL PRIMARY KEY,
    category VARCHAR(255),
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    order_index INTEGER DEFAULT 0,
    icon VARCHAR(255),
    is_published BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Featured Casts (`featured_casts`)
Homepage featured content
```sql
CREATE TABLE featured_casts (
    id SERIAL PRIMARY KEY,
    cast_id INTEGER REFERENCES casts(id),
    position INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    featured_until TIMESTAMP,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);
```

## Notifications

### Notifications (`notifications`)
User notification system
```sql
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    type VARCHAR(50),
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Site Notifications (`site_notifications`)
System-wide announcements
```sql
CREATE TABLE site_notifications (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255),
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info',
    is_active BOOLEAN DEFAULT TRUE,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    target_audience VARCHAR(50) DEFAULT 'all',
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);
```

## Creator Verification

### Creator Verification Requests (`creator_verification_requests`)
Creator ownership verification system
```sql
CREATE TABLE creator_verification_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    creator_id INTEGER REFERENCES creators(id),
    verification_code VARCHAR(50),
    social_media_links JSONB,
    status VARCHAR(20) DEFAULT 'pending',
    attempt_count INTEGER DEFAULT 0,
    last_attempt_at TIMESTAMP,
    verified_at TIMESTAMP,
    admin_notes TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    geo_location JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

## Awards System

### Award Types (`award_types`)
Award category definitions
```sql
CREATE TABLE award_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    icon VARCHAR(255),
    color VARCHAR(7),
    bass_coins_reward DECIMAL(10,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Awards (`awards`)
Individual award instances
```sql
CREATE TABLE awards (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    award_type_id INTEGER REFERENCES award_types(id),
    created_at TIMESTAMP DEFAULT NOW()
);
```

## Site Settings

### Site Settings (`site_settings`)
Global application configuration
```sql
CREATE TABLE site_settings (
    id SERIAL PRIMARY KEY,
    maintenance_mode BOOLEAN DEFAULT FALSE,
    maintenance_message TEXT,
    registration_enabled BOOLEAN DEFAULT TRUE,
    cache_enabled BOOLEAN DEFAULT FALSE,
    updated_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

## Tutorial System

### Tutorials (`tutorials`)
Tutorial/onboarding content
```sql
CREATE TABLE tutorials (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    icon VARCHAR(255),
    total_reward DECIMAL(10,2),
    required_role VARCHAR(20) DEFAULT 'user',
    status VARCHAR(20) DEFAULT 'draft',
    is_onboarding BOOLEAN DEFAULT FALSE,
    auto_start BOOLEAN DEFAULT FALSE,
    skippable BOOLEAN DEFAULT TRUE,
    trigger_page VARCHAR(255),
    created_by INTEGER REFERENCES users(id),
    updated_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Tutorial Steps (`tutorial_steps`)
Individual tutorial step content
```sql
CREATE TABLE tutorial_steps (
    id SERIAL PRIMARY KEY,
    tutorial_id INTEGER REFERENCES tutorials(id),
    title VARCHAR(255) NOT NULL,
    content TEXT,
    step_type VARCHAR(50) DEFAULT 'text',
    step_reward DECIMAL(10,2),
    step_order INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### User Tutorial Progress (`user_tutorial_progress`)
User progress through tutorials
```sql
CREATE TABLE user_tutorial_progress (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    tutorial_id INTEGER REFERENCES tutorials(id),
    completed BOOLEAN DEFAULT FALSE,
    skipped BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, tutorial_id)
);
```

## Key Relationships

1. **Users → Creators**: One-to-many (users can have multiple creator profiles)
2. **Creators → Casts**: One-to-many (creators can have multiple casts)
3. **Users → Collections**: One-to-many (users can have multiple collections)
4. **Collections → Casts**: Many-to-many (via collection_items)
5. **Users → Comments**: One-to-many (users can make multiple comments)
6. **Casts → Comments**: One-to-many (casts can have multiple comments)
7. **Users → Bass Coins**: One-to-many (via bass_coins_transactions)
8. **Users → Creeks**: Many-to-many (via creek_favorites)

## Indexes for Performance

Key indexes to implement for optimal performance:
- `users(email, username)`
- `casts(creator_id, created_at)`
- `comments(cast_id, created_at)`
- `bass_coins_transactions(user_id, created_at)`
- `creek_favorites(user_id, creek_id)`
- `notifications(user_id, is_read, created_at)`
- `creator_followers(creator_id, follower_id)`

## Migration Notes

When rebuilding in Python:
1. Use PostgreSQL as the primary database
2. Implement proper foreign key constraints
3. Add appropriate indexes for performance
4. Consider using SQLAlchemy or Django ORM
5. Implement database migrations for schema changes
6. Add data validation at the application level
7. Consider implementing database connection pooling
8. Add proper logging for database operations
