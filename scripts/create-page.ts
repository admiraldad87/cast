import fs from "fs";
import path from "path";

const pageName = process.argv[2]; // Expected to be passed as an argument
const basePath = "client/src/pages"; // Base path for pages
const routesDir = "server/routes"; // Base path for routes
const appPath = "server/app.ts"; // Path to app.ts

if (!pageName) {
  console.error("Please provide a page name.");
  process.exit(1);
}

// Convert page name to proper format (e.g., "my-page" -> "MyPage")
const pageComponentName = pageName
  .split("-")
  .map(part => part.charAt(0).toUpperCase() + part.slice(1))
  .join("");

// Create directories if they don't exist
const pageDir = path.join(basePath, path.dirname(pageName));
const routeDir = path.join(routesDir, path.dirname(pageName));

fs.mkdirSync(pageDir, { recursive: true });
fs.mkdirSync(routeDir, { recursive: true });

// Create the page component
const pageTemplate = `
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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

const pagePath = path.join(basePath, `${pageName}.tsx`);
fs.writeFileSync(pagePath, pageTemplate);
console.log(`✓ Created page at ${pagePath}`);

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

const routePath = path.join(routesDir, `${pageName}.ts`);
fs.writeFileSync(routePath, apiTemplate);
console.log(`✓ Created API route at ${routePath}`);

// Update routes.ts
const routesPath = path.join(routesDir, "routes.ts");
if (!fs.existsSync(routesPath)) {
  fs.writeFileSync(routesPath, `import { Router } from 'express';\n\nconst router = Router();\n\nexport default router;\n`);
}

let routesContent = fs.readFileSync(routesPath, "utf-8");
const importStatement = `import ${pageComponentName}Route from './${pageName}';\n`;
const useStatement = `router.use(${pageComponentName}Route);\n`;

if (!routesContent.includes(importStatement)) {
  routesContent = importStatement + routesContent;
}
if (!routesContent.includes(useStatement)) {
  routesContent += useStatement;
}

fs.writeFileSync(routesPath, routesContent);
console.log(`✓ Updated ${routesPath}`);

// Update App.tsx to include the new route
const appTsxPath = "client/src/App.tsx";
let appContent = fs.readFileSync(appTsxPath, "utf-8");

// Find the last Route component
const lastRouteIndex = appContent.lastIndexOf("</Route>");
if (lastRouteIndex !== -1) {
  const newRoute = `
        <Route
          path="/${pageName.toLowerCase()}"
          component={() => <PublicRoute component={${pageComponentName}} />}
        />
`;
  // Insert the new route before the last Switch closing tag
  const beforeContent = appContent.substring(0, lastRouteIndex + 8);
  const afterContent = appContent.substring(lastRouteIndex + 8);

  // Add import statement
  const importLine = `import ${pageComponentName} from "@/pages/${pageName}";\n`;
  appContent = appContent.replace(
    /import.*from.*\n/,
    match => match + importLine
  );

  // Add route
  appContent = beforeContent + newRoute + afterContent;
  fs.writeFileSync(appTsxPath, appContent);
  console.log(`✓ Updated ${appTsxPath}`);
}

console.log(`\n✨ Successfully created ${pageName} page and its API route!`);