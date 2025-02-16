import { Router } from 'express';
import { spawn } from 'child_process';
import path from 'path';
import { db } from '../../db';
import { pages, pagePermissions, menuItems } from '../../../db/schema';
import { checkPermission } from '../../middleware/auth';
import slugify from 'slugify';
import fs from 'fs';

const router = Router();

router.post('/pages', checkPermission('pages'), async (req, res) => {
  try {
    // Check admin access
    if (!req.user?.isAdmin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    console.log('Received create page request:', req.body);
    const { title, description, hasCustomCode } = req.body;

    if (!title) {
      console.log('Missing required field: title');
      return res.status(400).json({ error: 'Title is required' });
    }

    // Generate slug from title
    const slug = slugify(title, { lower: true });
    console.log('Generated slug:', slug);

    const customCodePath = hasCustomCode ? `client/src/pages/${slug}.tsx` : null;
    console.log('Custom code path:', customCodePath);

    // Create the page in the database
    console.log('Creating page in database...');
    const [page] = await db
      .insert(pages)
      .values({
        title,
        slug: `/${slug}`,
        description,
        hasCustomCode,
        customCodePath,
        createdBy: req.user.id,
      })
      .returning();

    console.log('Page created in database:', page);

    // Create default permissions
    console.log('Creating page permissions...');
    await db.insert(pagePermissions).values({
      pageId: page.id,
      guestAccess: true,
    });

    console.log('Page permissions created');

    // Add to main menu
    console.log('Adding to main menu...');
    await db.insert(menuItems).values({
      label: title,
      url: `/${slug}`,
      menuType: "main",
      permissionLevel: "guest",
      order: 0,
      active: true,
    });

    console.log('Added to main menu');

    // If custom code is needed, generate the file
    if (hasCustomCode) {
      console.log('Custom code requested, starting file generation...');
      const scriptPath = path.resolve(process.cwd(), 'scripts/create-page.ts');

      // Check if script exists
      if (!fs.existsSync(scriptPath)) {
        throw new Error(`Create page script not found at: ${scriptPath}`);
      }
      console.log('Create page script found at:', scriptPath);

      const scriptProcess = spawn('tsx', [scriptPath, slug], {
        stdio: 'pipe',
        cwd: process.cwd()
      });

      let output = '';
      let error = '';

      scriptProcess.stdout.on('data', (data) => {
        const chunk = data.toString();
        output += chunk;
        console.log('Script output:', chunk);
      });

      scriptProcess.stderr.on('data', (data) => {
        const chunk = data.toString();
        error += chunk;
        console.error('Script error:', chunk);
      });

      await new Promise((resolve, reject) => {
        scriptProcess.on('close', (code) => {
          console.log('Script exited with code:', code);
          if (code === 0) {
            resolve(output);
          } else {
            reject(new Error(`Script failed with code ${code}: ${error}`));
          }
        });
      });
    }

    console.log('Page creation completed successfully');
    res.json({
      success: true,
      page,
      customCodePath
    });

  } catch (error: any) {
    console.error('Error creating page:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Failed to create page',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

export default router;
import { Router } from 'express';
import { db } from '../../db';
import { pages, menuItems } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import fs from 'fs/promises';
import path from 'path';

const router = Router();

router.get('/api/admin/pages', async (req, res) => {
  if (!req.user?.isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const allPages = await db.query.pages.findMany({
      orderBy: (pages, { desc }) => [desc(pages.createdAt)],
    });
    res.json(allPages);
  } catch (error) {
    console.error('Error fetching pages:', error);
    res.status(500).json({ error: 'Failed to fetch pages' });
  }
});

router.delete('/api/admin/pages/:id', async (req, res) => {
  if (!req.user?.isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const pageId = parseInt(req.params.id);
    const [page] = await db
      .select()
      .from(pages)
      .where(eq(pages.id, pageId))
      .limit(1);

    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }

    // Delete menu items first
    await db.delete(menuItems).where(eq(menuItems.url, page.slug));

    // Delete page
    await db.delete(pages).where(eq(pages.id, pageId));

    // Delete file if it exists
    if (page.customCodePath) {
      try {
        await fs.unlink(path.resolve(process.cwd(), page.customCodePath));
      } catch (error) {
        console.error('Error deleting file:', error);
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting page:', error);
    res.status(500).json({ error: 'Failed to delete page' });
  }
});

router.put('/api/admin/pages/:id', async (req, res) => {
  if (!req.user?.isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const pageId = parseInt(req.params.id);
    const { title, description } = req.body;

    const [updatedPage] = await db
      .update(pages)
      .set({ title, description })
      .where(eq(pages.id, pageId))
      .returning();

    if (updatedPage) {
      // Update menu item if it exists
      await db
        .update(menuItems)
        .set({ label: title })
        .where(eq(menuItems.url, updatedPage.slug));
    }

    res.json(updatedPage);
  } catch (error) {
    console.error('Error updating page:', error);
    res.status(500).json({ error: 'Failed to update page' });
  }
});

router.get('/api/admin/pages/:id/code', async (req, res) => {
  if (!req.user?.isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const pageId = parseInt(req.params.id);
    const [page] = await db
      .select()
      .from(pages)
      .where(eq(pages.id, pageId))
      .limit(1);

    if (!page?.customCodePath) {
      return res.status(404).json({ error: 'Code not found' });
    }

    const code = await fs.readFile(path.resolve(process.cwd(), page.customCodePath), 'utf-8');
    res.json({ code });
  } catch (error) {
    console.error('Error fetching code:', error);
    res.status(500).json({ error: 'Failed to fetch code' });
  }
});

router.put('/api/admin/pages/:id/code', async (req, res) => {
  if (!req.user?.isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const pageId = parseInt(req.params.id);
    const { code } = req.body;

    const [page] = await db
      .select()
      .from(pages)
      .where(eq(pages.id, pageId))
      .limit(1);

    if (!page?.customCodePath) {
      return res.status(404).json({ error: 'Page not found' });
    }

    // Backup existing code
    const backupPath = `${page.customCodePath}.backup-${Date.now()}`;
    await fs.copyFile(
      path.resolve(process.cwd(), page.customCodePath),
      path.resolve(process.cwd(), backupPath)
    );

    // Save new code
    await fs.writeFile(path.resolve(process.cwd(), page.customCodePath), code);

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating code:', error);
    res.status(500).json({ error: 'Failed to update code' });
  }
});

export default router;
