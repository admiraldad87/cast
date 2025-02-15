import { Router } from 'express';
import { spawn } from 'child_process';
import path from 'path';
import { db } from '../../db';
import { pages, pagePermissions, menuItems } from '../../../db/schema';
import { checkPermission } from '../../middleware/auth';
import slugify from 'slugify';

const router = Router();

router.post('/api/admin/create-page', async (req, res) => {
  if (!req.user?.isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { title, description, hasCustomCode } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  try {
    // Generate slug from title
    const slug = slugify(title, { lower: true });
    const customCodePath = hasCustomCode ? `client/src/pages/${slug}.tsx` : null;

    // Create the page in the database first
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

    // Create default permissions (guest access enabled)
    await db.insert(pagePermissions).values({
      pageId: page.id,
      guestAccess: true,
    });

    // Add to main menu
    await db.insert(menuItems).values({
      label: title,
      url: `/${slug}`,
      menuType: "main",
      permissionLevel: "guest",
      order: 0,
      active: true,
    });

    // If custom code is needed, generate the file
    if (hasCustomCode) {
      const scriptPath = path.resolve(process.cwd(), 'scripts/create-page.ts');
      console.log('Executing create-page script at:', scriptPath);

      const scriptProcess = spawn('tsx', [scriptPath, slug], {
        stdio: 'pipe',
        cwd: process.cwd()
      });

      let output = '';
      let error = '';

      scriptProcess.stdout.on('data', (data) => {
        output += data.toString();
        console.log('Script output:', data.toString());
      });

      scriptProcess.stderr.on('data', (data) => {
        error += data.toString();
        console.error('Script error:', data.toString());
      });

      await new Promise((resolve, reject) => {
        scriptProcess.on('close', (code) => {
          console.log('Script exited with code:', code);
          if (code === 0) {
            resolve(output);
          } else {
            reject(new Error(error || 'Failed to create page file'));
          }
        });
      });
    }

    res.json({
      success: true,
      page,
      customCodePath,
    });
  } catch (error: any) {
    console.error('Error creating page:', error);
    res.status(500).json({ 
      error: 'Failed to create page',
      details: error.message 
    });
  }
});

export default router;