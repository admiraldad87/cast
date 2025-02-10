
# Permission Matrix Documentation

This document explains how to create and manage permissions in the permission matrix for different types of resources.

## Permission Types

The permission system supports three types of permissions:
- `page`: Controls access to specific pages/routes
- `feature`: Controls access to specific features/functionality  
- `resource`: Controls access to specific data resources

## Creating Permissions

### 1. Page Permissions

Page permissions control access to specific routes/pages in the application.

```sql
-- Example: Adding permission for the creeks page
INSERT INTO permissions (
  name,
  description, 
  type,
  admin_access,
  creator_access,
  user_access,
  guest_access
) VALUES (
  'creeks',
  'Access to creeks page and data',
  'page',
  true,    -- Admins can access
  true,    -- Creators can access
  true,    -- Users can access
  false    -- Guests cannot access
);
```

### 2. Feature Permissions 

Feature permissions control access to specific functionality within the application.

```sql
-- Example: Adding permission for creek editing feature
INSERT INTO permissions (
  name,
  description,
  type,
  admin_access,
  creator_access,
  user_access, 
  guest_access
) VALUES (
  'edit_creek',
  'Ability to edit creek information',
  'feature',
  true,    -- Admins can edit
  false,   -- Creators cannot edit
  false,   -- Users cannot edit
  false    -- Guests cannot edit
);
```

### 3. Resource Permissions

Resource permissions control access to specific data resources.

```sql
-- Example: Adding permission for a specific creek's data
INSERT INTO permissions (
  name,
  description,
  type,
  resource_type,
  resource_id,
  admin_access,
  creator_access,
  user_access,
  guest_access
) VALUES (
  'creek_123',
  'Access to creek 123 data',
  'resource',
  'creek',
  123,
  true,    -- Admins have access
  true,    -- Creators have access
  false,   -- Users do not have access
  false    -- Guests do not have access
);
```

## Implementing Permission Checks

1. In your route handlers, use the checkPermission middleware:

```typescript
import { checkPermission } from '../middleware/check-permission';

// For page access
app.get('/creeks', 
  checkPermission('page', 'creeks'),
  async (req, res) => {
    // Route handler code
  }
);

// For feature access
app.post('/api/creeks/:id/edit',
  checkPermission('feature', 'edit_creek'),
  async (req, res) => {
    // Route handler code
  }
);

// For resource access
app.get('/api/creeks/:id',
  checkPermission('resource', 'creek', req.params.id),
  async (req, res) => {
    // Route handler code
  }
);
```

## Permission Management

Permissions can be managed through:

1. Direct SQL inserts (for initial setup)
2. The permissions matrix UI at `/admin/permissions`
3. API endpoints:
   - GET `/api/admin/permissions`
   - POST `/api/admin/permissions`
   - PUT `/api/admin/permissions/:id`

## Best Practices

1. Always set admin_access to true for new permissions
2. Use descriptive names and descriptions
3. Keep permissions granular but not too fragmented
4. Document new permissions in your change management process
5. Test permission changes with different user roles

## Example Permission Sets

Here are some common permission configurations:

```sql
-- Public page access
INSERT INTO permissions (name, type, admin_access, creator_access, user_access, guest_access)
VALUES ('home', 'page', true, true, true, true);

-- Protected feature
INSERT INTO permissions (name, type, admin_access, creator_access, user_access, guest_access)
VALUES ('create_creek', 'feature', true, true, false, false);

-- Admin-only resource
INSERT INTO permissions (name, type, admin_access, creator_access, user_access, guest_access)
VALUES ('user_management', 'resource', true, false, false, false);
```
