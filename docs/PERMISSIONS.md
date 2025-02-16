# Permissions System Documentation

This document explains how to create and manage permissions in the system.

## Permission Types

The system supports three types of permissions:
- `page` - Controls access to specific pages/routes
- `feature` - Controls access to specific features/functionality
- `resource` - Controls access to specific data resources

### A. Creating API Endpoints
1. In `server/routes.ts`, add your new endpoint:

```typescript
// Example feature endpoint
app.post('/api/your-feature', 
  // Add permission middleware
  checkPermission('feature', 'your_feature_name'),
  async (req, res) => {
    try {
      // Your feature logic here
      // Example:
      const result = await db
        .insert(yourTable)
        .values(req.body)
        .returning();

      res.json(result);
    } catch (error) {
      console.error("Error in your feature:", error);
      res.status(500).send("Failed to process request");
    }
  }
);
```


## Adding a New Permission



### Option 1: Using Admin Panel
1. Navigate to `/admin/permissions` in your application
2. Click "Add Permission" button
3. Fill in the required fields:
   - Name (unique identifier)
   - Description
   - Type (page/feature/resource)
   - Access levels (admin/creator/user/guest)
4. For feature permissions, configure Bass Coins if needed
5. Click "Create" to save

### Option 2: Using SQL
Insert the permission directly into the database:

```sql

INSERT INTO permissions (
  name,
  description,
  type,
  admin_access,
  creator_access,
  user_access,
  guest_access
) VALUES (
  'your_feature_name',  -- Unique identifier for your feature
  'Description of what this permission controls',
  'feature',           -- Or 'page' or 'resource'
  true,                -- Admin access (usually true)
  false,               -- Creator access
  false,               -- Regular user access
  false                -- Guest access
);
```

## Code Integration



2. Define types in `shared/schema.ts` if needed:
```typescript
export interface YourFeatureType {
  id: number;
  // other fields
}
```

### B. Add Permission Check in Routes
The permission middleware protects your endpoint:
```typescript
import { checkPermission } from '../middleware/check-permission';

app.post('/api/your-feature', 
  checkPermission('feature', 'your_feature_name'),
  async (req, res) => {
    // Your feature code
  }
);
```

### B. Frontend Permission Check
In your React component, use the permission check:

```typescript
import { usePermission } from '@/hooks/use-permission';

function YourComponent() {
  const hasPermission = usePermission('your_feature_name');

  if (!hasPermission) {
    return <div>Access denied</div>;
  }

  return (
    // Your component content
  );
}
```

### Bass Coins Integration (Optional)

If your feature should award Bass Coins:

1. In the Admin Panel, go to Permissions
2. Find your feature permission
3. Click the Bass Coins icon
4. Configure:
   - Enable Bass Coins
   - Set default reward amount
   - Set limits (daily, weekly, monthly)
   - Set cooldown period

### Best Practices

1. Use descriptive names: `create_post` instead of just `create`
2. Always start with admin_access = true
3. Document the permission in this file
4. Test with different user roles
5. Consider Bass Coins implications

### Permission Naming Conventions

- Use lowercase with underscores
- Format: `action_resource` (e.g., `create_post`, `edit_profile`)
- Be specific but not overly verbose

### Quick Reference

Common permission types:
- Create: `create_resource`
- Read: `view_resource`
- Update: `edit_resource`
- Delete: `delete_resource`
- List: `list_resource`
- Manage: `manage_resource`

### Troubleshooting

1. Permission not working:
   - Check spelling matches exactly
   - Verify permission exists in database
   - Confirm user role has correct access level

2. Bass Coins not awarded:
   - Check Bass Coins configuration
   - Verify feature permission exists
   - Check daily/weekly limits

### Example

Adding a new "create blog post" feature:

```sql
INSERT INTO permissions (
  name,
  description,
  type,
  admin_access,
  creator_access,
  user_access,
  guest_access
) VALUES (
  'create_blog_post',
  'Ability to create new blog posts',
  'feature',
  true,
  true,
  false,
  false
);
```

Route implementation:
```typescript
app.post('/api/blog/posts', 
  checkPermission('feature', 'create_blog_post'),
  async (req, res) => {
    // Blog post creation logic
  }
);