const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Routes defined in React components
function findClientRoutes() {
  const clientRoutes = new Set();
  
  // Find all route declarations in client code
  try {
    const routePattern = /<Route\\s+path=['"]([\\/][^'"]*)['"]/g;
    const files = execSync('grep -r --include="*.tsx" --include="*.jsx" "Route\\s\\+path" client/src 2>/dev/null || echo ""').toString();
    
    files.split('\n').forEach(line => {
      if (!line) return;
      const matches = [...line.matchAll(/<Route\s+path=['"]([\/][^'"]*)['"]/g)];
      if (matches && matches.length) {
        matches.forEach(match => {
          if (match && match[1]) {
            clientRoutes.add(match[1]);
          }
        });
      }
    });
    
    // Look for useLocation/useRoute/Link components which might reference routes
    const linkPattern = /to=['"]([\\/][^'"]*)['"]/g;
    const linkFiles = execSync('grep -r --include="*.tsx" --include="*.jsx" "to=[\\"\\\'][/]" client/src 2>/dev/null || echo ""').toString();
    
    linkFiles.split('\n').forEach(line => {
      if (!line) return;
      const matches = [...line.matchAll(/to=['"]([\/][^'"]*)['"]/g)];
      if (matches && matches.length) {
        matches.forEach(match => {
          if (match && match[1]) {
            clientRoutes.add(match[1]);
          }
        });
      }
    });
    
    // Look for navigate('/route') calls
    const navigatePattern = /navigate\(['"]([\\/][^'"]*)['"]/g;
    const navigateFiles = execSync('grep -r --include="*.tsx" --include="*.jsx" "navigate(" client/src 2>/dev/null || echo ""').toString();
    
    navigateFiles.split('\n').forEach(line => {
      if (!line) return;
      const matches = [...line.matchAll(/navigate\(['"]([\/][^'"]*)['"]/g)];
      if (matches && matches.length) {
        matches.forEach(match => {
          if (match && match[1]) {
            clientRoutes.add(match[1]);
          }
        });
      }
    });
  } catch (error) {
    console.error('Error finding client routes:', error.message);
  }
  
  return Array.from(clientRoutes);
}

// Routes defined in Express (server-side)
function findServerRoutes() {
  const serverRoutes = new Set();
  
  try {
    // Find Express route declarations (app.get, app.post, etc.)
    const httpMethods = ['get', 'post', 'put', 'delete', 'patch'];
    
    httpMethods.forEach(method => {
      try {
        const routePattern = new RegExp(`app\\.${method}\\s*\\(['"]([\\/][^'"]*)['"]`, 'g');
        const files = execSync(`grep -r --include="*.ts" --include="*.js" "app\\.${method}" server 2>/dev/null || echo ""`).toString();
        
        files.split('\n').forEach(line => {
          if (!line) return;
          const matches = [...line.matchAll(new RegExp(`app\\.${method}\\s*\\(['"]([\\\/][^'"]*)['\"]`, 'g'))];
          if (matches && matches.length) {
            matches.forEach(match => {
              if (match && match[1]) {
                serverRoutes.add(match[1]);
              }
            });
          }
        });
      } catch (error) {
        // Skip if no matches for this method
      }
    });
    
    // Find router route declarations (router.get, router.post, etc.)
    httpMethods.forEach(method => {
      try {
        const routePattern = new RegExp(`router\\.${method}\\s*\\(['"]([\\/][^'"]*)['"]`, 'g');
        const files = execSync(`grep -r --include="*.ts" --include="*.js" "router\\.${method}" server 2>/dev/null || echo ""`).toString();
        
        files.split('\n').forEach(line => {
          if (!line) return;
          const matches = [...line.matchAll(new RegExp(`router\\.${method}\\s*\\(['"]([\\\/][^'"]*)['\"]`, 'g'))];
          if (matches && matches.length) {
            matches.forEach(match => {
              if (match && match[1]) {
                serverRoutes.add(match[1]);
              }
            });
          }
        });
      } catch (error) {
        // Skip if no matches for this method
      }
    });
    
    // Look for Express.Router usage
    try {
      const routerFiles = execSync('grep -r --include="*.ts" --include="*.js" "app\\.use" server 2>/dev/null || echo ""').toString();
      
      routerFiles.split('\n').forEach(line => {
        if (!line) return;
        const matches = [...line.matchAll(/app\.use\s*\(['"]([\/][^'"]*)['"]/g)];
        if (matches && matches.length) {
          matches.forEach(match => {
            if (match && match[1]) {
              serverRoutes.add(match[1]);
            }
          });
        }
      });
    } catch (error) {
      // Skip if no matches
    }
  } catch (error) {
    console.error('Error finding server routes:', error.message);
  }
  
  return Array.from(serverRoutes);
}

// Look for explicitly defined page components in the pages directory
function findPageComponents() {
  const pages = new Set();
  
  try {
    // Find all files in the pages directory and convert to routes
    const pageFiles = execSync('find client/src/pages -type f -name "*.tsx" -o -name "*.jsx" 2>/dev/null || echo ""').toString();
    
    pageFiles.split('\n').forEach(file => {
      if (!file) return;
      
      // Convert file path to route
      const route = file
        .replace('client/src/pages', '') // Remove base path
        .replace(/\.(tsx|jsx)$/, '') // Remove extension
        .replace(/\/index$/, '/') // Convert index to root
        .replace(/\[([^\]]+)\]/g, ':$1') // Convert [param] to :param
        .toLowerCase(); // Lowercase
      
      if (route) {
        pages.add(route);
      }
    });
  } catch (error) {
    console.error('Error finding page components:', error.message);
  }
  
  return Array.from(pages);
}

// Find routes in API directories
function findAPIRoutes() {
  const apiRoutes = new Set();
  
  try {
    const apiDirs = execSync('find server/routes -type d 2>/dev/null || echo ""').toString();
    
    apiDirs.split('\n').forEach(dir => {
      if (!dir || dir === 'server/routes') return;
      
      const basename = path.basename(dir);
      if (basename !== 'routes') {
        apiRoutes.add(`/api/${basename}`);
      }
    });
  } catch (error) {
    console.error('Error finding API routes:', error.message);
  }
  
  return Array.from(apiRoutes);
}

// Look for string literals that appear to be routes
function findPossibleRouteStrings() {
  const possibleRoutes = new Set();
  
  try {
    // Look for strings that look like admin routes
    const adminRoutesCmd = "grep -r '/admin/' --include='*.tsx' --include='*.jsx' --include='*.ts' --include='*.js' . 2>/dev/null || echo ''";
    const adminRoutes = execSync(adminRoutesCmd).toString();
    
    adminRoutes.split('\n').forEach(line => {
      if (!line) return;
      
      // Extract admin routes
      const matches = line.match(/\/admin\/[a-zA-Z0-9_/\-]+/g);
      if (matches) {
        matches.forEach(match => {
          possibleRoutes.add(match);
        });
      }
    });
    
    // Look for more API routes
    const apiRoutesCmd = "grep -r '/api/' --include='*.tsx' --include='*.jsx' --include='*.ts' --include='*.js' . 2>/dev/null || echo ''";
    const apiRoutes = execSync(apiRoutesCmd).toString();
    
    apiRoutes.split('\n').forEach(line => {
      if (!line) return;
      
      // Extract API routes
      const matches = line.match(/\/api\/[a-zA-Z0-9_/\-]+/g);
      if (matches) {
        matches.forEach(match => {
          // Clean up the route
          const cleanRoute = match.replace(/["'`,;:)]/g, '');
          if (cleanRoute.length > 5 && !cleanRoute.includes('*')) {
            possibleRoutes.add(cleanRoute);
          }
        });
      }
    });
    
    // Find routes in component files
    const componentRoutesCmd = "find client/src/components -type f -name '*.tsx' -o -name '*.jsx' 2>/dev/null";
    const componentFiles = execSync(componentRoutesCmd).toString().split('\n');
    
    componentFiles.forEach(file => {
      if (!file) return;
      try {
        const content = fs.readFileSync(file, 'utf8');
        const routeMatches = content.match(/(?:to|href|path)=["']([/][a-zA-Z0-9_/\-]+)["']/g);
        
        if (routeMatches) {
          routeMatches.forEach(match => {
            const routeMatch = match.match(/["']([/][a-zA-Z0-9_/\-]+)["']/);
            if (routeMatch && routeMatch[1]) {
              possibleRoutes.add(routeMatch[1]);
            }
          });
        }
      } catch (err) {
        // Skip file if can't read
      }
    });
  } catch (error) {
    console.error('Error finding route strings:', error.message);
  }
  
  return Array.from(possibleRoutes);
}

// Main
function generateSitemap() {
  const clientRoutes = findClientRoutes();
  const serverRoutes = findServerRoutes();
  const pageComponents = findPageComponents();
  const apiRoutes = findAPIRoutes();
  const possibleRoutes = findPossibleRouteStrings();
  
  // Combine all routes
  const allRoutes = new Set([
    ...clientRoutes,
    ...serverRoutes,
    ...pageComponents,
    ...apiRoutes,
    ...possibleRoutes
  ]);
  
  // Organize by categories
  const frontendRoutes = Array.from(allRoutes).filter(route => !route.startsWith('/api/')).sort();
  const apiEndpoints = Array.from(allRoutes).filter(route => route.startsWith('/api/')).sort();
  
  // Further categorize frontend routes
  const adminRoutes = frontendRoutes.filter(route => route.includes('/admin/'));
  const userRoutes = frontendRoutes.filter(route => !route.includes('/admin/'));
  
  // Create sitemap output
  let output = "# OurCasts Complete Sitemap\n\n";
  
  output += "## User Routes\n";
  userRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  output += "\n## Admin Routes\n";
  adminRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  output += "\n## API Endpoints\n";
  apiEndpoints.forEach(route => {
    output += `- ${route}\n`;
  });
  
  // Save to file
  fs.writeFileSync('ourcasts-sitemap.md', output);
  console.log('Sitemap generated at ourcasts-sitemap.md');
}

generateSitemap();