
-- Add individual permission type
ALTER TYPE permission_type ADD VALUE IF NOT EXISTS 'individual';

-- Create user_permissions table
CREATE TABLE IF NOT EXISTS user_permissions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, permission_id)
);

-- Add login permission
INSERT INTO permissions (name, description, type, admin_access, creator_access, user_access, guest_access)
VALUES ('can_login', 'Controls whether a user can log into the system', 'individual', true, true, true, false);
