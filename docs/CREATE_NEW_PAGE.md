
# Guide: Creating a New Page in the Application

## Initial Setup

### 1. Database Setup

First, ensure your database schema is up to date:

```bash
npm run db:push
```

This command will apply any pending schema changes to your database.

### 2. Starting the Development Server

The development server runs both the backend and frontend:

```bash
npm run dev
```

This will start:
- Backend server on port 5000
- Frontend dev server with hot reloading
- Database connection
- WebSocket server for live updates

### 3. Environment Variables

Ensure your database connection is configured in the environment variables:
- `DATABASE_URL`: Your PostgreSQL connection string

You can set these in the Secrets tab in your Repl.

## Creating a New Page

## 1. Create the Page Component

First, copy the template files from `client/src/pages/templates/` to create your new page:

1. Copy `TEMPLATE.tsx` for your page component:
   ```bash
   cp client/src/pages/templates/TEMPLATE.tsx client/src/pages/your-page.tsx
   ```

2. If you need an API route, copy `api-template.ts`:
   ```bash
   cp client/src/pages/templates/api-template.ts server/routes/your-route.ts
   ```

The templates provide a starting point with:
- Basic page structure
- Loading states
- Error handling
- Toast notifications
- API route setup with permissions

For example, to create a "Reports" page:

```tsx
// client/src/pages/reports.tsx
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function ReportsPage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Example query
  const { data, isLoading: dataLoading } = useQuery({
    queryKey: ['/api/reports'],
  });

  if (dataLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b pb-8">
        <h1 className="text-4xl font-bold">Reports</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          View and manage reports
        </p>
      </div>
      <div className="grid gap-4">
        <Card className="p-6">
          <h2 className="text-2xl font-semibold mb-4">Section Title</h2>
          <p className="text-muted-foreground mb-4">
            Section description or content goes here
          </p>
          <Button>Action Button</Button>
        </Card>
      </div>
    </div>
  );
}
```

## 2. Add Route to App.tsx

Add your new route to `client/src/App.tsx`:

```tsx
<Route 
  path="/reports" 
  component={() => <ProtectedRoute component={ReportsPage} />} 
/>
```

## 3. Update Database Schema (if needed)

If your page needs new database tables, update `db/schema.ts`:

```typescript
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  userId: integer("user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Add type export
export type Report = typeof reports.$inferSelect;

// Add schema exports
export const insertReportSchema = createInsertSchema(reports);
export const selectReportSchema = createSelectSchema(reports);

// Add relations if needed
export const reportsRelations = relations(reports, ({ one }) => ({
  user: one(users, {
    fields: [reports.userId],
    references: [users.id],
  }),
}));
```

## 4. Add API Routes

Add your API routes in `server/routes.ts`:

```typescript
// GET reports
app.get("/api/reports", checkPermission('reports'), async (req, res) => {
  if (!req.user) {
    return res.status(401).send("Unauthorized");
  }

  try {
    const allReports = await db.query.reports.findMany({
      orderBy: (reports, { desc }) => [desc(reports.createdAt)],
      with: {
        user: true,
      },
    });

    res.json(allReports);
  } catch (error) {
    console.error("Error fetching reports:", error);
    res.status(500).send("Internal server error");
  }
});

// POST new report
app.post("/api/reports", checkPermission('reports'), async (req, res) => {
  if (!req.user) {
    return res.status(401).send("Unauthorized");
  }

  try {
    const [report] = await db
      .insert(reports)
      .values({
        ...req.body,
        userId: req.user.id,
      })
      .returning();

    res.json(report);
  } catch (error) {
    console.error("Error creating report:", error);
    res.status(500).send("Internal server error");
  }
});
```

## 5. Add Navigation Menu Item

Add a database record in the `menu_items` table:

```sql
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active)
VALUES ('Reports', '/reports', 'FileText', 'main', 'user', 5, true);
```

## 6. Add Permissions

Add necessary permissions in the `permissions` table:

```sql
INSERT INTO permissions (name, description, type, admin_access, creator_access, user_access, guest_access)
VALUES ('reports', 'Access to reports page', 'page', true, true, false, false);
```

## 7. Add Client-Side Query Hook (Optional)

Create a custom hook in `client/src/hooks/use-reports.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useReports() {
  return useQuery({
    queryKey: ['/api/reports'],
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data) => {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create report');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reports'] });
    },
  });
}
```

## Testing Your New Page

1. Save all files
2. Ensure the development server is running
3. Navigate to your new page URL
4. Test all functionality:
   - Data loading
   - Form submissions
   - Error states
   - Loading states
5. Check browser console for errors
6. Verify permissions work as expected

## Common Issues & Solutions

1. **404 Error**: Check if the route is properly added to App.tsx
2. **Database Errors**: Verify schema changes and run migrations
3. **Permission Issues**: Check permission configuration in the database
4. **API Errors**: Verify route handlers and database queries
5. **TypeScript Errors**: Ensure all types are properly defined and imported

## Best Practices

1. Follow existing naming conventions
2. Reuse common components from `components/ui`
3. Implement proper loading and error states
4. Add type definitions for all data structures
5. Include proper permission checks
6. Use existing hooks and utilities
7. Follow the established folder structure
8. Use consistent styling patterns
