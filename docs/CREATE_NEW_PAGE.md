
# Guide: Creating a New Page in the Application

This guide will walk you through the complete process of adding a new page to the application.

## 1. Create the Page Component

First, create a new TypeScript file in `client/src/pages/`. For example, to create a "Reports" page:

```tsx
// client/src/pages/reports.tsx
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';

export default function ReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['/api/reports'],
  });

  if (isLoading) {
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
        {/* Your page content here */}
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

## 3. Update Database Schema

If your page needs new database tables, update `db/schema.ts`:

```typescript
// Example new table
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
app.get("/api/reports", async (req, res) => {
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
app.post("/api/reports", async (req, res) => {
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

Add your page to the navigation menu by inserting a record in the `menu_items` table:

```sql
INSERT INTO menu_items (label, url, icon, menu_type, permission_level, "order", active)
VALUES ('Reports', '/reports', 'FileText', 'main', 'user', 5, true);
```

## 6. Add Permissions (if needed)

If you need specific permissions, add them to the `permissions` table:

```sql
INSERT INTO permissions (name, description, type, admin_access, creator_access, user_access, guest_access)
VALUES ('reports', 'Access to reports page', 'page', true, true, false, false);
```

## 7. Add Client-Side Query Hook (Optional)

Create a custom hook in `client/src/hooks/` for data fetching:

```typescript
// client/src/hooks/use-reports.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Report } from '@db/schema';

export function useReports() {
  return useQuery<Report[]>({
    queryKey: ['/api/reports'],
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: Partial<Report>) => {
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

1. Make sure all files are saved
2. Run any necessary database migrations
3. Start the development server
4. Navigate to your new page URL
5. Test all functionality
6. Check console for errors
7. Verify permissions work as expected

## Common Issues & Solutions

1. **404 Error**: Check if the route is properly added to App.tsx
2. **Database Errors**: Verify schema changes and run migrations
3. **Permission Issues**: Check permission configuration
4. **API Errors**: Verify route handlers and database queries
5. **TypeScript Errors**: Ensure all types are properly defined

Remember to follow the existing patterns in the codebase for consistency.
