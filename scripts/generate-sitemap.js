const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Routes defined in React components
function findClientRoutes() {
  const clientRoutes = new Set();
  
  // Find all route declarations in client code
  try {
    const routePattern = /<Route\\s+path=['"]([\\/][^'"]*)['"]/g;
    const files = execSync('grep -r --include="*.tsx" --include="*.jsx" "Route\\s\\+path" client/src').toString();
    
    files.split('\n').forEach(line => {
      const matches = line.match(routePattern);
      if (matches) {
        matches.forEach(match => {
          const routeMatch = match.match(/<Route\s+path=['"]([\/][^'"]*)['"]/);
          if (routeMatch && routeMatch[1]) {
            clientRoutes.add(routeMatch[1]);
          }
        });
      }
    });
    
    // Look for useLocation/useRoute/Link components which might reference routes
    const linkPattern = /to=['"]([\\/][^'"]*)['"]/g;
    const linkFiles = execSync('grep -r --include="*.tsx" --include="*.jsx" "to=[\\"\\\'][/]" client/src').toString();
    
    linkFiles.split('\n').forEach(line => {
      const matches = line.match(linkPattern);
      if (matches) {
        matches.forEach(match => {
          const routeMatch = match.match(/to=['"]([\/][^'"]*)['"]/);
          if (routeMatch && routeMatch[1]) {
            clientRoutes.add(routeMatch[1]);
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
        const files = execSync(`grep -r --include="*.ts" --include="*.js" "app\\.${method}" server`).toString();
        
        files.split('\n').forEach(line => {
          const matches = line.match(routePattern);
          if (matches) {
            matches.forEach(match => {
              const routeMatch = match.match(new RegExp(`app\\.${method}\\s*\\(['"]([\\\/][^'"]*)['\"]`));
              if (routeMatch && routeMatch[1]) {
                serverRoutes.add(routeMatch[1]);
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
        const files = execSync(`grep -r --include="*.ts" --include="*.js" "router\\.${method}" server`).toString();
        
        files.split('\n').forEach(line => {
          const matches = line.match(routePattern);
          if (matches) {
            matches.forEach(match => {
              const routeMatch = match.match(new RegExp(`router\\.${method}\\s*\\(['"]([\\\/][^'"]*)['\"]`));
              if (routeMatch && routeMatch[1]) {
                serverRoutes.add(routeMatch[1]);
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
      const routerFiles = execSync('grep -r --include="*.ts" --include="*.js" "app\\.use" server').toString();
      const routerPattern = /app\.use\s*\(['"]([\\/][^'"]*)['"]/g;
      
      routerFiles.split('\n').forEach(line => {
        const matches = line.match(routerPattern);
        if (matches) {
          matches.forEach(match => {
            const routeMatch = match.match(/app\.use\s*\(['"]([\/][^'"]*)['"]/);
            if (routeMatch && routeMatch[1]) {
              serverRoutes.add(routeMatch[1]);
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

// Main
function generateSitemap() {
  const clientRoutes = findClientRoutes();
  const serverRoutes = findServerRoutes();
  
  // Organize by categories
  const frontendRoutes = clientRoutes.filter(route => !route.startsWith('/api/'));
  const apiRoutes = serverRoutes.filter(route => route.startsWith('/api/'));
  const adminRoutes = [...clientRoutes, ...serverRoutes].filter(route => route.includes('/admin/'));
  
  // Sort routes
  frontendRoutes.sort();
  apiRoutes.sort();
  adminRoutes.sort();
  
  // Create sitemap output
  let output = "# OurCasts Sitemap\n\n";
  
  output += "## Frontend Routes\n";
  frontendRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  output += "\n## API Routes\n";
  apiRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  output += "\n## Admin Routes\n";
  adminRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  // Save to file
  fs.writeFileSync('ourcasts-sitemap.md', output);
  console.log('Sitemap generated at ourcasts-sitemap.md');
}

generateSitemap();
