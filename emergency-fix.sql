-- EMERGENCY DIRECT SQL PATCH FOR GOOGLE AUTHENTICATION
-- Run this directly on the production database to fix the error:
-- {"message":"Failed to create user: there is no parameter $1"}

-- Step 1: Add the role column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'role'
    ) THEN
        ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user';
        RAISE NOTICE 'Added role column to users table';
    ELSE
        RAISE NOTICE 'Role column already exists';
    END IF;
END $$;

-- Step 2: Fix any users with NULL role values
UPDATE users 
SET role = 'user' 
WHERE role IS NULL;

-- Step 3: Create a helper function for creating Google users correctly
CREATE OR REPLACE FUNCTION create_google_user(
    p_username TEXT,
    p_email TEXT,
    p_password TEXT,
    p_google_id TEXT,
    p_google_profile_url TEXT,
    p_avatar_url TEXT
) RETURNS TABLE (
    id INTEGER,
    username TEXT,
    email TEXT,
    google_id TEXT,
    avatar_url TEXT,
    is_admin BOOLEAN,
    role TEXT
) AS $$
BEGIN
    RETURN QUERY
    INSERT INTO users (
        username, 
        email, 
        password, 
        google_id, 
        google_profile_url, 
        avatar_url, 
        email_verified,
        role
    ) VALUES (
        p_username, 
        p_email, 
        p_password, 
        p_google_id, 
        p_google_profile_url, 
        p_avatar_url, 
        true,
        'user'
    )
    RETURNING id, username, email, google_id, avatar_url, is_admin, role;
END;
$$ LANGUAGE plpgsql;

-- Step 4: Create a helper function for linking Google accounts
CREATE OR REPLACE FUNCTION link_google_account(
    p_email TEXT,
    p_google_id TEXT,
    p_google_profile_url TEXT,
    p_avatar_url TEXT
) RETURNS TABLE (
    id INTEGER,
    username TEXT,
    email TEXT,
    is_admin BOOLEAN,
    role TEXT
) AS $$
BEGIN
    RETURN QUERY
    UPDATE users 
    SET 
        google_id = p_google_id,
        google_profile_url = p_google_profile_url,
        avatar_url = COALESCE(avatar_url, p_avatar_url),
        email_verified = true,
        role = COALESCE(role, 'user')
    WHERE email = p_email
    RETURNING id, username, email, is_admin, role;
END;
$$ LANGUAGE plpgsql;

-- Step 5: Create a debug view for Google users
CREATE OR REPLACE VIEW google_users_view AS
SELECT 
    id, 
    username, 
    email, 
    google_id, 
    google_profile_url, 
    avatar_url, 
    role,
    email_verified,
    created_at,
    CASE WHEN updated_at IS NULL THEN 'missing' ELSE 'present' END as updated_at_status
FROM users
WHERE google_id IS NOT NULL;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Emergency Google authentication patch applied successfully!';
END $$;