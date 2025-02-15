import fs from "fs";
import path from "path";

const pageName = process.argv[2]; // Expected to be passed as an argument
const basePath = "client/src/pages"; // Base path for pages
const routesDir = "server/routes"; // Base path for routes

if (!pageName) {
  console.error("Please provide a page name.");
  process.exit(1);
}

// Ensure the directories exist
if (!fs.existsSync(basePath)) {
  console.error(`Base path ${basePath} does not exist. Creating it.`);
  fs.mkdirSync(basePath, { recursive: true });
  console.log(`${basePath} created.`);
}

if (!fs.existsSync(routesDir)) {
  console.error(`Routes path ${routesDir} does not exist. Creating it.`);
  fs.mkdirSync(routesDir, { recursive: true });
  console.log(`${routesDir} created.`);
}

// Step 2: Create the page component
const pageTemplate = `
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import React from 'react';

export default function ${pageName}() {
  // Example query
  const { data, isLoading } = useQuery(['/${pageName}'], fetch${pageName});

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      <h1>${pageName} Page</h1>
      {/* Page content here */}
      <Button onClick={() => alert('Action performed!')}>Action</Button>
    </div>
  );
}

async function fetch${pageName}() {
  const response = await fetch('/api/${pageName}');
  return response.json();
}
`;

try {
  fs.writeFileSync(path.join(basePath, `${pageName}.tsx`), pageTemplate);
  console.log(`Page created at ${basePath}/${pageName}.tsx`);
} catch (error) {
  console.error(`Failed to create page: ${error.message}`);
}

// Step 3: Create the API endpoint
const apiTemplate = `
import { Router } from 'express';

const router = Router();

router.get('/api/${pageName}', async (req, res) => {
  // Fetch data for ${pageName} here
  res.json({ message: 'Data for ${pageName}' });
});

export default router;
`;

try {
  fs.writeFileSync(path.join(routesDir, `${pageName}.ts`), apiTemplate);
  console.log(`API route created at ${routesDir}/${pageName}.ts`);
} catch (error) {
  console.error(`Failed to create API route: ${error.message}`);
}

// Step 4: Update routes.ts
const routesPath = path.join(routesDir, "routes.ts");
let routesFile = fs.existsSync(routesPath)
  ? fs.readFileSync(routesPath, "utf-8")
  : "";
routesFile += `\nimport ${pageName}Route from './${pageName}';\n`;
routesFile += `router.use(${pageName}Route);\n`;
fs.writeFileSync(routesPath, routesFile);
console.log(`Updated ${routesPath} to include ${pageName}Route`);

// Step 5: Update app.ts
const appPath = path.join("server/app.ts");
let appFile = fs.existsSync(appPath) ? fs.readFileSync(appPath, "utf-8") : "";
appFile += `\napp.use('/${pageName}', require('./routes/${pageName}').default);\n`;
fs.writeFileSync(appPath, appFile);
console.log(`Updated ${appPath} to use the API route for ${pageName}`);

console.log(`Page and API for "${pageName}" created successfully.`);
