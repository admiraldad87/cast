const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Find user-facing frontend routes
function findFrontendRoutes() {
  const frontendRoutes = new Set();
  
  try {
    console.log("Searching for frontend routes...");
    
    // Find all Route components in client code
    const routeComponents = execSync("grep -r '<Route' --include='*.tsx' --include='*.jsx' client/src 2>/dev/null || echo ''").toString();
    
    routeComponents.split('\n').forEach(line => {
      if (!line) return;
      
      const routePath = line.match(/path=["']([^'"]*?)["']/);
      if (routePath && routePath[1] && !routePath[1].includes('/admin')) {
        frontendRoutes.add(routePath[1]);
      }
    });
    
    // Find all Link components
    const linkComponents = execSync("grep -r '<Link' --include='*.tsx' --include='*.jsx' client/src 2>/dev/null || echo ''").toString();
    
    linkComponents.split('\n').forEach(line => {
      if (!line) return;
      
      const linkTo = line.match(/to=["']([^'"]*?)["']/);
      if (linkTo && linkTo[1] && linkTo[1].startsWith('/') && !linkTo[1].includes('/admin')) {
        frontendRoutes.add(linkTo[1]);
      }
    });
    
    // Find all navigate() calls
    const navigateCalls = execSync("grep -r 'navigate(' --include='*.tsx' --include='*.jsx' client/src 2>/dev/null || echo ''").toString();
    
    navigateCalls.split('\n').forEach(line => {
      if (!line) return;
      
      const navigateTo = line.match(/navigate\(["']([^'"]*?)["']/);
      if (navigateTo && navigateTo[1] && navigateTo[1].startsWith('/') && !navigateTo[1].includes('/admin')) {
        frontendRoutes.add(navigateTo[1]);
      }
    });
    
    // Find all page components in pages directory
    const pageFiles = execSync("find client/src/pages -type f -name '*.tsx' -o -name '*.jsx' | grep -v admin 2>/dev/null || echo ''").toString();
    
    pageFiles.split('\n').forEach(file => {
      if (!file) return;
      
      // Convert file path to route
      let route = file
        .replace('client/src/pages', '') // Remove base path
        .replace(/\.(tsx|jsx)$/, '') // Remove extension
        .replace(/\/index$/, '/') // Convert index to root
        .toLowerCase(); // Lowercase
      
      if (route && route !== '/admin') {
        frontendRoutes.add(route);
      }
    });
  } catch (error) {
    console.error("Error finding frontend routes:", error);
  }
  
  return Array.from(frontendRoutes).sort();
}

// Find all admin routes in the codebase
function findAdminRoutes() {
  const adminRoutes = new Set();
  
  try {
    console.log("Searching for admin routes...");
    
    // Look for strings that look like admin routes
    const result = execSync("grep -r '/admin/' --include='*.tsx' --include='*.jsx' --include='*.ts' --include='*.js' client/ 2>/dev/null || echo ''").toString();
    
    result.split('\n').forEach(line => {
      if (!line) return;
      
      // Extract admin routes with regex
      const matches = line.match(/\/admin\/[a-zA-Z0-9_/\-]+/g);
      if (matches) {
        matches.forEach(match => {
          // Clean the route
          const cleanRoute = match.replace(/['"`,;:)]/g, '');
          adminRoutes.add(cleanRoute);
        });
      }
    });
    
    // Also check for <Route path="/admin/*" components
    const routeMatches = execSync("grep -r 'path=\"/admin' --include='*.tsx' --include='*.jsx' client/ 2>/dev/null || echo ''").toString();
    
    routeMatches.split('\n').forEach(line => {
      if (!line) return;
      
      const routePath = line.match(/path=["']\/admin\/[^'"]*["']/);
      if (routePath) {
        const route = routePath[0].replace(/path=["']/, '').replace(/["']$/, '');
        adminRoutes.add(route);
      }
    });
    
    // Find all admin page components
    const adminPages = execSync("find client/src/pages/admin -type f -name '*.tsx' -o -name '*.jsx' 2>/dev/null || echo ''").toString();
    
    adminPages.split('\n').forEach(file => {
      if (!file) return;
      
      // Convert file path to route
      let route = file
        .replace('client/src/pages', '') // Remove base path
        .replace(/\.(tsx|jsx)$/, '') // Remove extension
        .replace(/\/index$/, '/') // Convert index to root
        .toLowerCase(); // Lowercase
      
      if (route) {
        adminRoutes.add(route);
      }
    });
  } catch (error) {
    console.error("Error finding admin routes:", error);
  }
  
  return Array.from(adminRoutes).sort();
}

// Find API routes
function findAPIRoutes() {
  const apiRoutes = new Set();
  
  try {
    console.log("Searching for API routes...");
    
    // Look for any strings that mention /api/ in routes.ts
    try {
      const apiStrings = execSync("grep -r -o '/api/[a-zA-Z0-9_/\\-:]*' --include='routes.ts' server/ 2>/dev/null || echo ''").toString();
      
      apiStrings.split('\n').forEach(line => {
        if (!line || line.includes(':')) return;
        apiRoutes.add(line);
      });
    } catch (error) {
      console.error("Error finding API strings:", error);
    }
    
    // Look for Express route declarations (app.get, app.post, etc.)
    const httpMethods = ['get', 'post', 'put', 'delete', 'patch'];
    
    httpMethods.forEach(method => {
      try {
        const files = execSync(`grep -r "app\\.${method}" --include="*.ts" --include="*.js" server/ 2>/dev/null || echo ""`).toString();
        
        files.split('\n').forEach(line => {
          if (!line) return;
          
          const routeMatch = line.match(/app\.${method}\s*\(['"](\/api\/[^'"]*)['"]/);
          if (routeMatch && routeMatch[1]) {
            apiRoutes.add(routeMatch[1]);
          }
        });
        
        // Also check router methods
        const routerFiles = execSync(`grep -r "router\\.${method}" --include="*.ts" --include="*.js" server/ 2>/dev/null || echo ""`).toString();
        
        routerFiles.split('\n').forEach(line => {
          if (!line) return;
          
          const routeMatch = line.match(/router\.${method}\s*\(['"](\/api\/[^'"]*)['"]/);
          if (routeMatch && routeMatch[1]) {
            apiRoutes.add(routeMatch[1]);
          }
          
          // Check for relative paths in route files (like '/users')
          const relativeMatch = line.match(/router\.${method}\s*\(['"]([^'"]*)['"]/);
          if (relativeMatch && relativeMatch[1] && line.includes('/routes/')) {
            // Get the containing directory
            const dirMatch = line.match(/server\/routes\/([^\/]+)/);
            if (dirMatch && dirMatch[1]) {
              const endpoint = relativeMatch[1].startsWith('/') 
                ? `/api/${dirMatch[1]}${relativeMatch[1]}` 
                : `/api/${dirMatch[1]}/${relativeMatch[1]}`;
              apiRoutes.add(endpoint);
            }
          }
        });
      } catch (error) {
        // Skip if no matches
      }
    });
    
    // Also check for routes in routes directory structure
    const routeDirs = execSync("find server/routes -type d 2>/dev/null || echo ''").toString();
    routeDirs.split('\n').forEach(dir => {
      if (!dir || dir === 'server/routes') return;
      
      const basename = path.basename(dir);
      if (basename !== 'routes') {
        apiRoutes.add(`/api/${basename}`);
      }
    });
    
    // Look for fetch calls to API endpoints in client code
    try {
      const fetchCalls = execSync("grep -r \"fetch('/api/\" --include='*.tsx' --include='*.jsx' client/ 2>/dev/null || echo ''").toString();
      
      fetchCalls.split('\n').forEach(line => {
        if (!line) return;
        
        const matches = line.match(/fetch\(['"]\/api\/[^'"]*['"]/g);
        if (matches) {
          matches.forEach(match => {
            const endpoint = match.match(/['"]([^'"]*)['"]/);
            if (endpoint && endpoint[1]) {
              apiRoutes.add(endpoint[1]);
            }
          });
        }
      });
    } catch (error) {
      // Skip if no matches
    }
  } catch (error) {
    console.error("Error finding API routes:", error);
  }
  
  return Array.from(apiRoutes).sort();
}

// Main function
function generateSitemap() {
  const frontendRoutes = findFrontendRoutes();
  const adminRoutes = findAdminRoutes();
  const apiRoutes = findAPIRoutes();
  
  console.log(`Found ${frontendRoutes.length} frontend routes, ${adminRoutes.length} admin routes, and ${apiRoutes.length} API routes`);
  
  // Create sitemap output
  let output = "# OurCasts Complete Sitemap\n\n";
  
  output += "## User-Facing Routes\n";
  frontendRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  output += "\n## Admin Routes\n";
  adminRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  output += "\n## API Endpoints\n";
  apiRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  // Save to file
  fs.writeFileSync('complete-sitemap.md', output);
  console.log('Complete sitemap generated at complete-sitemap.md');
}

generateSitemap();