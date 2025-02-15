import fs from "fs";
import path from "path";

console.log('Starting create-page script');
console.log('Arguments:', process.argv);

const pageName = process.argv[2]; // Expected to be passed as an argument

if (!pageName) {
  console.error("Error: No page name provided");
  process.exit(1);
}

console.log('Creating page with name:', pageName);

// Convert page name to proper format (e.g., "my-page" -> "MyPage")
const pageComponentName = pageName
  .split("-")
  .map(part => part.charAt(0).toUpperCase() + part.slice(1))
  .join("");

console.log('Component name:', pageComponentName);

try {
  // Create the page component
  const pageTemplate = `
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Title: ${pageComponentName}
export default function ${pageComponentName}() {
  const { data, isLoading } = useQuery({
    queryKey: ['/api/${pageName.toLowerCase()}'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>${pageComponentName}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Add your content here */}
        </CardContent>
      </Card>
    </div>
  );
}
`;

  // Create the API route
  const apiTemplate = `
import { Router } from 'express';

const router = Router();

router.get('/api/${pageName.toLowerCase()}', async (req, res) => {
  try {
    // Add your data fetching logic here
    res.json({ message: 'Hello from ${pageName} API' });
  } catch (error) {
    console.error(\`Error in ${pageName} API:\`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
`;

  // Ensure directories exist
  const pageDir = path.join(process.cwd(), 'client/src/pages');
  const routeDir = path.join(process.cwd(), 'server/routes');

  console.log('Creating directories if they don\'t exist...');
  console.log('Page directory:', pageDir);
  console.log('Route directory:', routeDir);

  fs.mkdirSync(pageDir, { recursive: true });
  fs.mkdirSync(routeDir, { recursive: true });

  // Write files
  const pagePath = path.join(pageDir, `${pageName}.tsx`);
  const routePath = path.join(routeDir, `${pageName}.ts`);

  console.log('Writing page file to:', pagePath);
  fs.writeFileSync(pagePath, pageTemplate.trim());
  console.log('✓ Created page component');

  console.log('Writing route file to:', routePath);
  fs.writeFileSync(routePath, apiTemplate.trim());
  console.log('✓ Created API route');

  // Update routes.ts
  const routesPath = path.join(routeDir, 'routes.ts');
  console.log('Updating routes file at:', routesPath);

  let routesContent = '';

  if (fs.existsSync(routesPath)) {
    routesContent = fs.readFileSync(routesPath, 'utf-8');
    console.log('Existing routes file found');
  } else {
    routesContent = `import { Router } from 'express';\n\nconst router = Router();\n\nexport default router;\n`;
    console.log('Creating new routes file');
  }

  const importStatement = `import ${pageComponentName}Route from './${pageName}';\n`;
  const useStatement = `router.use(${pageComponentName}Route);\n`;

  console.log('Adding import statement:', importStatement);
  console.log('Adding use statement:', useStatement);

  if (!routesContent.includes(importStatement)) {
    routesContent = importStatement + routesContent;
  }
  if (!routesContent.includes(useStatement)) {
    routesContent = routesContent.replace('export default router;', `${useStatement}\nexport default router;`);
  }

  fs.writeFileSync(routesPath, routesContent);
  console.log('✓ Updated routes configuration');

  console.log(`\n✨ Successfully created ${pageName} page and its API route!`);
  process.exit(0);
} catch (error) {
  console.error('Failed to create page:', error);
  console.error('Error stack:', error.stack);
  process.exit(1);
}