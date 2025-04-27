# Admin Route Template 

This document provides a standard template for adding new admin routes to ensure consistency and prevent wrapping issues.

## Standard Admin Route Pattern

When adding a new admin route to the App.tsx file, always use this pattern:

```jsx
<Route
  path="/admin/your-route-name"
  component={() => (
    <ProtectedRoute
      component={() => (
        <Suspense
          fallback={
            <div className="flex items-center justify-center min-h-[50vh]">
              <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
            </div>
          }
        >
          <AdminLayout>
            <YourComponent />
          </AdminLayout>
        </Suspense>
      )}
      requireAdmin
    />
  )}
/>
```

## Key Structure Points

1. **Component Nesting Order**:
   - Route → ProtectedRoute → Suspense → AdminLayout → YourComponent

2. **Important Details**:
   - The `ProtectedRoute` is the outer wrapper and receives `requireAdmin`
   - The `Suspense` provides loading state while your component loads
   - The `AdminLayout` is applied directly to your component

3. **Import Requirements**:
   - Ensure your component is imported at the top of App.tsx
   - For lazily loaded components, use `import YourComponent from "@/pages/admin/your-component"`

## Common Issues This Pattern Prevents

1. Multiple layout wrappings
2. Authentication bypass issues
3. Route protection inconsistencies
4. Component loading issues

## Alternative: For Lazy Loading

For lazy loading components (recommended for admin routes):

```jsx
// At the top with other imports
const YourComponent = lazy(() => import("@/pages/admin/your-component"));

// In the route definition
<Route
  path="/admin/your-route-name"
  component={() => (
    <ProtectedRoute
      component={() => (
        <Suspense
          fallback={
            <div className="flex items-center justify-center min-h-[50vh]">
              <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
            </div>
          }
        >
          <AdminLayout>
            <YourComponent />
          </AdminLayout>
        </Suspense>
      )}
      requireAdmin
    />
  )}
/>
```

## Testing Your Route

After adding a new route, ensure that:
1. The admin layout renders correctly
2. Admin authorization works properly
3. Non-admin users cannot access the route
4. The component loads with proper layout