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
          <YourComponent />
        </Suspense>
      )}
      requireAdmin
      layout={AdminLayout}
    />
  )}
/>
```

## ⚠️ IMPORTANT: Avoid Double Layout Wrapping

Never use this incorrect pattern that causes double wrapping:

```jsx
// INCORRECT - DO NOT USE
<ProtectedRoute
  component={() => (
    <Suspense>
      <AdminLayout> <!-- WRONG: AdminLayout inside component prop -->
        <YourComponent />
      </AdminLayout>
    </Suspense>
  )}
  requireAdmin
/>
```

Instead, let ProtectedRoute handle the layout through its dedicated `layout` prop:

```jsx
// CORRECT
<ProtectedRoute
  component={() => (
    <Suspense>
      <YourComponent />
    </Suspense>
  )}
  requireAdmin
  layout={AdminLayout} <!-- CORRECT: Pass layout as a prop -->
/>
```

## Key Structure Points

1. **Component Nesting Order**:
   - Route → ProtectedRoute (with layout prop) → Suspense → YourComponent

2. **Important Details**:
   - The `ProtectedRoute` component receives both `requireAdmin` and `layout={AdminLayout}`
   - The `Suspense` provides loading state while your component loads
   - Your component is used directly inside Suspense without additional wrapping

3. **Import Requirements**:
   - Ensure your component is imported at the top of App.tsx
   - For lazily loaded components, use `import YourComponent from "@/pages/admin/your-component"`

## How It Works

The `ProtectedRoute` component includes a `LayoutWrapper` that applies the specified layout:

```jsx
function ProtectedRoute({
  component: Component,
  requireAdmin = false,
  layout: Layout = MainLayout,
  ...rest
}) {
  // Auth logic here...
  
  return <LayoutWrapper component={Component} layout={Layout} {...rest} />;
}

function LayoutWrapper({
  component: Component,
  layout: Layout,
  ...rest
}) {
  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}
```

## Common Issues This Pattern Prevents

1. Double layout wrapping (which causes UI issues)
2. Authentication bypass issues
3. Route protection inconsistencies
4. Component loading issues

## Alternative: For Lazy Loading

For lazy loading components (recommended for admin routes):

```jsx
// At the top with other imports
const YourComponent = lazy(() => import("@/pages/admin/your-component"));

// In the route definition (same pattern as above)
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
          <YourComponent />
        </Suspense>
      )}
      requireAdmin
      layout={AdminLayout}
    />
  )}
/>
```

## Testing Your Route

After adding a new route, ensure that:
1. The admin layout renders correctly (without double headers/footers)
2. Admin authorization works properly
3. Non-admin users cannot access the route
4. The component loads with proper layout