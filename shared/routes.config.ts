// Centralized route configuration for the OurCasts platform
// This file is used by both the page generator and server validation

export interface RouteConfig {
  path: string;
  component: string;
  title?: string;
  layout?: 'public' | 'admin' | 'creator';
  requiresAuth?: boolean;
  requiresAdmin?: boolean;
  dynamicValidation?: {
    type: 'creator' | 'cast' | 'lure' | 'tournament' | 'collection' | 'user';
    pattern: RegExp;
  };
}

// All application routes
export const routes: RouteConfig[] = [
  // Public routes
  { path: '/', component: 'Home', title: 'Home' },
  { path: '/login', component: 'Login', title: 'Login' },
  { path: '/register', component: 'Register', title: 'Register' },
  { path: '/add-cast', component: 'AddCast', title: 'Add Cast', requiresAuth: true },
  { path: '/creators', component: 'Creators', title: 'Creators' },
  { path: '/creeks', component: 'Creeks', title: 'Creeks' },
  { path: '/lures', component: 'Lures', title: 'Lures' },
  { path: '/tournaments', component: 'Tournaments', title: 'Tournaments' },
  { path: '/collections', component: 'Collections', title: 'Collections' },
  { path: '/forum', component: 'Forum', title: 'Forum' },
  { path: '/profile', component: 'Profile', title: 'Profile', requiresAuth: true },
  { path: '/catches', component: 'Catches', title: 'Catches' },
  { path: '/weather', component: 'Weather', title: 'Weather' },
  { path: '/bass-coins', component: 'BassCoins', title: 'Bass Coins' },
  { path: '/simple-test', component: 'SimpleTest', title: 'Simple Test' },
  
  // Trip tracking routes
  { path: '/trips', component: 'Trips', title: 'Trips', requiresAuth: true },
  { path: '/trips/create', component: 'CreateTrip', title: 'Create Trip', requiresAuth: true },
  
  // Dynamic public routes
  {
    path: '/creator/:id',
    component: 'CreatorDetail',
    dynamicValidation: { type: 'creator', pattern: /^\/creator\/(\d+)$/ }
  },
  {
    path: '/cast/:id',
    component: 'CastDetail',
    dynamicValidation: { type: 'cast', pattern: /^\/cast\/(\d+)$/ }
  },
  {
    path: '/tournament/:id',
    component: 'TournamentDetail',
    dynamicValidation: { type: 'tournament', pattern: /^\/tournament\/(\d+)$/ }
  },
  {
    path: '/collection/:id',
    component: 'CollectionDetail',
    dynamicValidation: { type: 'collection', pattern: /^\/collection\/(\d+)$/ }
  },
  {
    path: '/user/:id',
    component: 'UserProfile',
    dynamicValidation: { type: 'user', pattern: /^\/user\/(\d+)$/ }
  },
  
  // Admin routes
  { path: '/admin', component: 'AdminDashboard', title: 'Dashboard', layout: 'admin', requiresAdmin: true },
  { path: '/admin/dashboard', component: 'AdminDashboard', title: 'Dashboard', layout: 'admin', requiresAdmin: true },
  { path: '/admin/users', component: 'AdminUsers', title: 'Users', layout: 'admin', requiresAdmin: true },
  { path: '/admin/creators', component: 'AdminCreators', title: 'Creators', layout: 'admin', requiresAdmin: true },
  { path: '/admin/casts', component: 'AdminCasts', title: 'Casts', layout: 'admin', requiresAdmin: true },
  { path: '/admin/creeks', component: 'AdminCreeks', title: 'Creeks', layout: 'admin', requiresAdmin: true },
  { path: '/admin/lures', component: 'AdminLures', title: 'Lures', layout: 'admin', requiresAdmin: true },
  { path: '/admin/tournaments', component: 'AdminTournaments', title: 'Tournaments', layout: 'admin', requiresAdmin: true },
  { path: '/admin/collections', component: 'AdminCollections', title: 'Collections', layout: 'admin', requiresAdmin: true },
  { path: '/admin/permissions', component: 'AdminPermissions', title: 'Permissions', layout: 'admin', requiresAdmin: true },
  { path: '/admin/bass-coins', component: 'AdminBassCoins', title: 'Bass Coins', layout: 'admin', requiresAdmin: true },
  { path: '/admin/menu', component: 'AdminMenu', title: 'Menu', layout: 'admin', requiresAdmin: true },
  { path: '/admin/pages', component: 'AdminPages', title: 'Pages', layout: 'admin', requiresAdmin: true },
  { path: '/admin/blog', component: 'AdminBlog', title: 'Blog', layout: 'admin', requiresAdmin: true },
  { path: '/admin/forum', component: 'AdminForum', title: 'Forum', layout: 'admin', requiresAdmin: true },
  { path: '/admin/redirects', component: 'AdminRedirects', title: 'Redirects', layout: 'admin', requiresAdmin: true },
  { path: '/admin/feature-management', component: 'FeatureManagement', title: 'Feature Management', layout: 'admin', requiresAdmin: true },
  { path: '/admin/final-test', component: 'FinalTest', title: 'Final Test', layout: 'admin', requiresAdmin: true },
  { path: '/admin/test-generator', component: 'TestGenerator', title: 'Test Generator', layout: 'admin', requiresAdmin: true },
];

// Get routes that need dynamic validation
export function getDynamicRoutes() {
  return routes.filter(r => r.dynamicValidation);
}

// Check if a path matches any route
export function isValidRoute(path: string): boolean {
  // Check static routes
  const staticRoute = routes.find(r => !r.path.includes(':') && r.path === path);
  if (staticRoute) return true;
  
  // Check dynamic routes
  const dynamicRoutes = getDynamicRoutes();
  for (const route of dynamicRoutes) {
    if (route.dynamicValidation?.pattern.test(path)) {
      return true;
    }
  }
  
  // Allow any /admin/* route for flexibility
  if (path.startsWith('/admin/')) return true;
  
  // Allow any other route to go to React for client-side 404
  return true; // Let React handle unknown routes
}

// Get validation info for a path
export function getValidationInfo(path: string) {
  const dynamicRoutes = getDynamicRoutes();
  for (const route of dynamicRoutes) {
    const match = path.match(route.dynamicValidation?.pattern || /$/);
    if (match) {
      return {
        type: route.dynamicValidation?.type,
        id: match[1]
      };
    }
  }
  return null;
}