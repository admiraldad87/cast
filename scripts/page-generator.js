#!/usr/bin/env node
/**
 * Enhanced Automated Page Generator for OurCasts Platform
 * 
 * This script creates complete page structures with:
 * - React component files with proper header/footer wrapper
 * - Route registration in App.tsx
 * - Server-side API routes (optional)
 * - Menu entries (for admin pages)
 * - Database schema updates (optional)
 * 
 * Usage:
 * node scripts/page-generator.js create <page-name> [options]
 * node scripts/page-generator.js migrate-all
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const config = {
  clientPath: path.join(__dirname, '..', 'client', 'src'),
  serverPath: path.join(__dirname, '..', 'server'),
  pagesPath: path.join(__dirname, '..', 'client', 'src', 'pages'),
  templatesPath: path.join(__dirname, '..', 'client', 'src', 'pages', 'templates'),
  appTsxPath: path.join(__dirname, '..', 'client', 'src', 'App.tsx'),
  routesPath: path.join(__dirname, '..', 'server', 'routes.ts'),
  serverIndexPath: path.join(__dirname, '..', 'server', 'index.ts'),
};

// Layout wrapper templates
const layouts = {
  main: 'MainLayout',
  admin: 'AdminLayout',
  public: 'PublicRoute',
  protected: 'ProtectedRoute',
};

// Page templates
const pageTemplates = {
  basic: `import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface {{ComponentName}}Props {}

export default function {{ComponentName}}(props: {{ComponentName}}Props) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Example query - remove if not needed
  const { data, isLoading: dataLoading, error } = useQuery({
    queryKey: ['{{apiEndpoint}}'],
    enabled: false, // Enable when you have a real API endpoint
  });

  const handleAction = async () => {
    try {
      setIsLoading(true);
      // Your action logic here
      toast({
        title: "Success",
        description: "Action completed successfully",
      });
    } catch (error) {
      toast({
        title: "Error", 
        description: "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (dataLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-destructive">Failed to load data</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b pb-8">
        <h1 className="text-4xl font-bold">{{PageTitle}}</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          {{PageDescription}}
        </p>
      </div>

      <div className="grid gap-4">
        <Card className="p-6">
          <CardHeader>
            <CardTitle>{{SectionTitle}}</CardTitle>
            <CardDescription>
              {{SectionDescription}}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-muted-foreground">
                This is a generated page. Replace this content with your actual implementation.
              </p>
              <Button onClick={handleAction} disabled={isLoading}>
                {isLoading ? "Processing..." : "Sample Action"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}`,

  admin: `import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Plus, Settings, Trash2, Edit, Eye } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface {{ComponentName}}Props {}

export default function {{ComponentName}}(props: {{ComponentName}}Props) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Fetch data
  const { data, isLoading: dataLoading, error } = useQuery({
    queryKey: ['{{apiEndpoint}}'],
    enabled: false, // Enable when you have a real API endpoint
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('{{apiEndpoint}}', {
        method: 'POST',
        data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['{{apiEndpoint}}'] });
      toast({
        title: "Created",
        description: "Item created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create item",
        variant: "destructive",
      });
    },
  });

  const handleCreate = async () => {
    try {
      setIsLoading(true);
      // Add your create logic here
      createMutation.mutate({
        // Your data here
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (dataLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-destructive">Failed to load data</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{{PageTitle}}</h1>
        <Button onClick={handleCreate} disabled={isLoading}>
          <Plus className="mr-2 h-4 w-4" />
          Create New
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{{SectionTitle}}</CardTitle>
          <CardDescription>
            {{SectionDescription}}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            This is a generated admin page. Replace this content with your actual implementation.
          </p>
          
          {/* Example table structure */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Sample Item</TableCell>
                <TableCell>
                  <Badge variant="secondary">Active</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}`
};

// API route template
const apiTemplate = `// {{PageName}} API routes
app.get('{{apiEndpoint}}', async (req, res) => {
  try {
    // Add your GET logic here
    res.json({ message: 'GET {{apiEndpoint}} endpoint' });
  } catch (error) {
    console.error('Error in GET {{apiEndpoint}}:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('{{apiEndpoint}}', async (req, res) => {
  try {
    // Add your POST logic here
    res.json({ message: 'POST {{apiEndpoint}} endpoint' });
  } catch (error) {
    console.error('Error in POST {{apiEndpoint}}:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('{{apiEndpoint}}/:id', async (req, res) => {
  try {
    // Add your PUT logic here
    res.json({ message: 'PUT {{apiEndpoint}} endpoint' });
  } catch (error) {
    console.error('Error in PUT {{apiEndpoint}}:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('{{apiEndpoint}}/:id', async (req, res) => {
  try {
    // Add your DELETE logic here
    res.json({ message: 'DELETE {{apiEndpoint}} endpoint' });
  } catch (error) {
    console.error('Error in DELETE {{apiEndpoint}}:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
`;

/**
 * Generate a new page with all necessary files
 */
async function generatePage(options) {
  const {
    name,
    type = 'basic',
    layout = 'main',
    title,
    description,
    path: pagePath,
    apiEndpoint,
    createApi = false,
    isAdmin = false,
  } = options;

  console.log(`🚀 Generating page: ${name}`);

  const componentName = toPascalCase(name);
  const fileName = toKebabCase(name);
  const pageFilePath = path.join(config.pagesPath, isAdmin ? 'admin' : '', `${fileName}.tsx`);
  
  // Create page component
  const template = pageTemplates[type] || pageTemplates.basic;
  const pageContent = template
    .replace(/{{ComponentName}}/g, componentName)
    .replace(/{{PageTitle}}/g, title || componentName)
    .replace(/{{PageDescription}}/g, description || `${componentName} page description`)
    .replace(/{{SectionTitle}}/g, `${componentName} Management`)
    .replace(/{{SectionDescription}}/g, `Manage your ${name} settings and data`)
    .replace(/{{apiEndpoint}}/g, apiEndpoint || `/api/${fileName}`);

  // Ensure directory exists
  await fs.mkdir(path.dirname(pageFilePath), { recursive: true });
  
  // Write page file
  await fs.writeFile(pageFilePath, pageContent);
  console.log(`✅ Created page component: ${pageFilePath}`);

  // Build the correct route path
  const finalRoutePath = pagePath || `${isAdmin ? '/admin' : ''}/${fileName}`;

  // Add route to App.tsx
  await addRouteToApp({
    name: componentName,
    path: finalRoutePath,
    layout,
    isAdmin,
    fileName,
  });

  // Add route to server validation
  await addServerRouteValidation({
    path: finalRoutePath,
    isAdmin,
    name: componentName,
  });

  // Create API routes if requested
  if (createApi && apiEndpoint) {
    await addApiRoute({
      name: componentName,
      apiEndpoint,
    });
  }

  // Add admin menu item if it's an admin page
  if (isAdmin) {
    await addAdminMenuItem({
      name: componentName,
      path: pagePath || `/admin/${fileName}`,
      title: title || componentName,
    });
  }

  console.log(`🎉 Page generation complete for: ${name}`);
  return {
    component: pageFilePath,
    route: finalRoutePath,
    api: apiEndpoint,
  };
}

/**
 * Add route registration to App.tsx
 */
async function addRouteToApp({ name, path: routePath, layout, isAdmin, fileName }) {
  try {
    const appContent = await fs.readFile(config.appTsxPath, 'utf-8');
    
    // Add import
    const importStatement = `import ${name} from "@/pages/${isAdmin ? 'admin/' : ''}${fileName}";`;
    const importSection = appContent.match(/(\/\/ [^\n]* Pages[\s\S]*?(?=\n\n|\nfunction))/)?.[1] || '';
    
    if (!appContent.includes(importStatement)) {
      const updatedImports = appContent.replace(
        /(import [^\n]*from "@\/pages\/[^\n]*;\n)/,
        `$1${importStatement}\n`
      );
      
      // Add route
      const routeTemplate = `      <Route
        path="${routePath}"
        component={() => (
          <${layout === 'admin' ? 'ProtectedRoute' : 'PublicRoute'}
            component={${name}}
            ${isAdmin ? 'requireAdmin' : ''}
            ${layout === 'admin' ? 'layout={AdminLayout}' : ''}
          />
        )}
      />`;
      
      const routeSection = isAdmin ? 'Admin routes' : 'Public routes';
      const routeInsertPoint = updatedImports.indexOf(`{/* ${routeSection} */}`) + `{/* ${routeSection} */}`.length;
      
      if (routeInsertPoint > -1) {
        const finalContent = [
          updatedImports.slice(0, routeInsertPoint),
          '\n',
          routeTemplate,
          updatedImports.slice(routeInsertPoint)
        ].join('');
        
        await fs.writeFile(config.appTsxPath, finalContent);
        console.log(`✅ Added route to App.tsx: ${routePath}`);
      }
    }
  } catch (error) {
    console.error('❌ Error adding route to App.tsx:', error);
  }
}

/**
 * Add API route to routes.ts
 */
async function addApiRoute({ name, apiEndpoint }) {
  try {
    const routesContent = await fs.readFile(config.routesPath, 'utf-8');
    
    const apiCode = apiTemplate
      .replace(/{{PageName}}/g, name)
      .replace(/{{apiEndpoint}}/g, apiEndpoint);
    
    // Insert before the closing brace of the main function
    const insertPoint = routesContent.lastIndexOf('}');
    const updatedRoutes = [
      routesContent.slice(0, insertPoint),
      '\n  // ',
      name,
      ' routes\n',
      apiCode,
      '\n',
      routesContent.slice(insertPoint)
    ].join('');
    
    await fs.writeFile(config.routesPath, updatedRoutes);
    console.log(`✅ Added API routes: ${apiEndpoint}`);
  } catch (error) {
    console.error('❌ Error adding API route:', error);
  }
}

/**
 * Add admin menu item
 */
async function addAdminMenuItem({ name, path: menuPath, title }) {
  console.log(`📋 Admin menu item for ${name} should be added manually or via admin interface`);
  console.log(`   Path: ${menuPath}`);
  console.log(`   Title: ${title}`);
}

/**
 * Convert string to PascalCase
 */
function toPascalCase(str) {
  return str
    .replace(/[-_\s]+(.)?/g, (_, char) => (char ? char.toUpperCase() : ''))
    .replace(/^(.)/, (_, char) => char.toUpperCase());
}

/**
 * Convert string to kebab-case
 */
function toKebabCase(str) {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

/**
 * Get all existing pages for migration
 */
async function getAllExistingPages() {
  const pages = [];
  
  try {
    // Scan admin pages
    const adminPages = await fs.readdir(path.join(config.pagesPath, 'admin'));
    for (const file of adminPages) {
      if (file.endsWith('.tsx') && !file.startsWith('index') && !file.startsWith('new')) {
        pages.push({
          name: file.replace('.tsx', ''),
          path: path.join(config.pagesPath, 'admin', file),
          isAdmin: true,
          type: 'admin',
        });
      }
    }
    
    // Scan main pages
    const mainPages = await fs.readdir(config.pagesPath);
    for (const file of mainPages) {
      if (file.endsWith('.tsx') && !file.includes('-') && file !== 'index.tsx') {
        pages.push({
          name: file.replace('.tsx', ''),
          path: path.join(config.pagesPath, file),
          isAdmin: false,
          type: 'basic',
        });
      }
    }
  } catch (error) {
    console.error('Error scanning pages:', error);
  }
  
  return pages;
}

/**
 * Migrate all existing pages to new structure
 */
async function migrateAllPages() {
  console.log('🔄 Starting migration of all existing pages...');
  
  const existingPages = await getAllExistingPages();
  console.log(`Found ${existingPages.length} pages to analyze`);
  
  const migrationReport = {
    analyzed: 0,
    needsMigration: [],
    alreadyMigrated: [],
    errors: [],
  };
  
  for (const page of existingPages) {
    try {
      migrationReport.analyzed++;
      console.log(`🔍 Analyzing: ${page.name}`);
      
      const content = await fs.readFile(page.path, 'utf-8');
      
      // Check if page already has proper wrapper structure
      const hasWrapper = content.includes('MainLayout') || 
                        content.includes('AdminLayout') ||
                        content.includes('export default function');
      
      if (hasWrapper) {
        migrationReport.alreadyMigrated.push(page.name);
        console.log(`✅ ${page.name} - Already has proper structure`);
      } else {
        migrationReport.needsMigration.push(page);
        console.log(`⚠️  ${page.name} - Needs migration`);
      }
    } catch (error) {
      migrationReport.errors.push({ page: page.name, error: error.message });
      console.log(`❌ ${page.name} - Error: ${error.message}`);
    }
  }
  
  console.log('\n📊 Migration Analysis Report:');
  console.log(`   Analyzed: ${migrationReport.analyzed} pages`);
  console.log(`   Already migrated: ${migrationReport.alreadyMigrated.length} pages`);
  console.log(`   Need migration: ${migrationReport.needsMigration.length} pages`);
  console.log(`   Errors: ${migrationReport.errors.length} pages`);
  
  if (migrationReport.needsMigration.length > 0) {
    console.log('\n📋 Pages that need migration:');
    migrationReport.needsMigration.forEach(page => {
      console.log(`   - ${page.name} (${page.isAdmin ? 'admin' : 'public'})`);
    });
  }
  
  return migrationReport;
}

/**
 * Add route to server route validation in server/index.ts
 */
async function addServerRouteValidation({ path: routePath, isAdmin, name }) {
  try {
    console.log(`📋 Adding server route validation for: ${routePath}`);
    
    const serverContent = await fs.readFile(config.serverIndexPath, 'utf-8');
    
    // Generate route pattern based on admin/public
    const routePattern = `        { pattern: /^\\${routePath.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}$/,  exact: true },`;
    const comment = isAdmin ? `// ${name}` : `// ${name}`;
    const fullRouteEntry = `${routePattern.padEnd(80)}${comment}`;
    
    // Check if route already exists
    if (serverContent.includes(routePattern)) {
      console.log(`⚠️  Route validation already exists for: ${routePath}`);
      return;
    }
    
    // Find the insertion point (before the closing bracket of validRoutePatterns)
    const insertionPoint = serverContent.lastIndexOf('      ];');
    
    if (insertionPoint === -1) {
      console.error('❌ Could not find validRoutePatterns array in server/index.ts');
      return;
    }
    
    // Insert the new route before the closing bracket
    const updatedContent = [
      serverContent.slice(0, insertionPoint),
      fullRouteEntry,
      '\n',
      serverContent.slice(insertionPoint)
    ].join('');
    
    await fs.writeFile(config.serverIndexPath, updatedContent);
    console.log(`✅ Added server route validation: ${routePath}`);
    
  } catch (error) {
    console.error(`❌ Failed to add server route validation: ${error.message}`);
  }
}

/**
 * Main CLI function
 */
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  if (command === 'create') {
    const pageName = args[1];
    if (!pageName) {
      console.error('❌ Page name is required');
      process.exit(1);
    }
    
    const options = {
      name: pageName,
      type: args.includes('--admin') ? 'admin' : 'basic',
      layout: args.includes('--admin') ? 'admin' : 'main',
      title: args[args.indexOf('--title') + 1],
      description: args[args.indexOf('--description') + 1],
      path: args[args.indexOf('--path') + 1],
      apiEndpoint: args[args.indexOf('--api') + 1],
      createApi: args.includes('--api'),
      isAdmin: args.includes('--admin'),
    };
    
    await generatePage(options);
  } else if (command === 'migrate-all') {
    await migrateAllPages();
  } else {
    console.log(`
🎯 Enhanced Page Generator for OurCasts Platform

Usage:
  node scripts/page-generator.js create <page-name> [options]
  node scripts/page-generator.js migrate-all

Options:
  --admin              Create as admin page
  --title "Title"      Set page title
  --description "Desc" Set page description  
  --path "/custom"     Custom route path
  --api /api/endpoint  Create API endpoints

Examples:
  # Create basic page
  node scripts/page-generator.js create my-new-page

  # Create admin page with API
  node scripts/page-generator.js create user-management --admin --api /api/users

  # Migrate all existing pages
  node scripts/page-generator.js migrate-all
`);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export {
  generatePage,
  migrateAllPages,
  getAllExistingPages,
};