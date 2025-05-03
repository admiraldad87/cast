const { execSync } = require('child_process');
const fs = require('fs');

// Find dynamic routes with parameters
function findDynamicRoutes() {
  const dynamicRoutes = new Set();
  
  try {
    console.log("Searching for dynamic routes with parameters...");
    
    // Look for Route components with parameters
    const routeComponents = execSync("grep -r '<Route' --include='*.tsx' --include='*.jsx' client/src 2>/dev/null || echo ''").toString();
    
    routeComponents.split('\n').forEach(line => {
      if (!line) return;
      
      const routePath = line.match(/path=["']([^'"]*?)["']/);
      if (routePath && routePath[1] && (routePath[1].includes(':') || routePath[1].includes('*'))) {
        dynamicRoutes.add(routePath[1]);
      }
    });
    
    // Find dynamic route expressions in useParams hooks
    const useParams = execSync("grep -r 'useParams' --include='*.tsx' --include='*.jsx' client/src 2>/dev/null || echo ''").toString();
    
    useParams.split('\n').forEach(line => {
      if (!line) return;
      
      // Find the component file
      const filePath = line.split(':')[0];
      if (!filePath) return;
      
      try {
        // Read the file content
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Find Route components in the same file
        const routeMatches = content.match(/<Route[^>]*path=["']([^'"]*?)["'][^>]*>/g);
        if (routeMatches) {
          routeMatches.forEach(route => {
            const path = route.match(/path=["']([^'"]*?)["']/);
            if (path && path[1] && (path[1].includes(':') || path[1].includes('*'))) {
              dynamicRoutes.add(path[1]);
            }
          });
        }
      } catch (error) {
        // Skip file if can't read
      }
    });
    
    // Find URL patterns in API calls that match dynamic routes
    const apiCalls = execSync("grep -r -o '/api/[a-zA-Z0-9_/\\-:]*' --include='*.tsx' --include='*.jsx' --include='*.ts' --include='*.js' . 2>/dev/null || echo ''").toString();
    
    apiCalls.split('\n').forEach(line => {
      if (!line || !line.includes(':')) return;
      
      // Extract the API route pattern
      const match = line.match(/\/api\/[a-zA-Z0-9_/\-:]+/);
      if (match && match[0]) {
        dynamicRoutes.add(match[0]);
      }
    });
    
    // Find dynamic segments through file name patterns
    const pageFiles = execSync("find client/src/pages -name '*.tsx' -o -name '*.jsx' | grep '\\[' 2>/dev/null || echo ''").toString();
    
    pageFiles.split('\n').forEach(file => {
      if (!file) return;
      
      // Extract dynamic segments from filenames like [id].tsx or [slug].tsx
      const segments = file.match(/\[([^\]]+)\]/g);
      if (segments) {
        // Reconstruct the route
        let route = file
          .replace('client/src/pages', '') // Remove base path
          .replace(/\.(tsx|jsx)$/, '') // Remove extension
          .replace(/\/index$/, '/') // Convert index to root
          .replace(/\[([^\]]+)\]/g, ':$1') // Convert [param] to :param
          .toLowerCase(); // Lowercase
        
        if (route) {
          dynamicRoutes.add(route);
        }
      }
    });
    
    // Look for routes with placeholders like :id, :userId, etc.
    const placeholderRoutes = execSync("grep -r -o '/[a-zA-Z0-9_/\\-]*:[a-zA-Z0-9_\\-]*[a-zA-Z0-9_/\\-]*' --include='*.ts' --include='*.js' --include='*.tsx' --include='*.jsx' . 2>/dev/null || echo ''").toString();
    
    placeholderRoutes.split('\n').forEach(line => {
      if (!line) return;
      
      // Clean the route
      const cleanRoute = line.replace(/['"`,;:)]/g, '');
      if (cleanRoute.startsWith('/') && cleanRoute.includes(':')) {
        dynamicRoutes.add(cleanRoute);
      }
    });
  } catch (error) {
    console.error("Error finding dynamic routes:", error);
  }
  
  return Array.from(dynamicRoutes).sort();
}

// Main function
function generateDynamicRoutesList() {
  const dynamicRoutes = findDynamicRoutes();
  
  console.log(`Found ${dynamicRoutes.length} dynamic routes with parameters`);
  
  // Create output
  let output = "# OurCasts Dynamic Routes\n\n";
  output += "The following routes contain parameters (e.g., :id, :slug) and are used for dynamic content:\n\n";
  
  dynamicRoutes.forEach(route => {
    output += `- ${route}\n`;
  });
  
  // Add explanation of parameters
  output += "\n## Parameter Explanation\n\n";
  output += "- `:id` - Usually refers to a numeric identifier for a resource (cast, creator, etc.)\n";
  output += "- `:slug` - Text-based identifier, often used for SEO-friendly URLs\n";
  output += "- `:creatorId` - Identifier for a specific creator\n";
  output += "- `:castId` - Identifier for a specific cast\n";
  output += "- `:stepId` - Identifier for a tutorial step\n";
  output += "- `:tutorialId` - Identifier for a tutorial\n";
  output += "- `:commentId` - Identifier for a comment\n";
  output += "- `:catchId` - Identifier for a catch (in tournaments)\n";
  output += "- `:tournamentId` - Identifier for a tournament\n";
  
  // Save to file
  fs.writeFileSync('dynamic-routes.md', output);
  console.log('Dynamic routes list generated at dynamic-routes.md');
}

generateDynamicRoutesList();