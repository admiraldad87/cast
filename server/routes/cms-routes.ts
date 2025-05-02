import express from 'express';
import { cmsPages, cmsPagePermissions, insertCmsPageSchema, insertCmsPagePermissionsSchema } from '../../shared/schema';
import { db } from '../db';
import { eq, and, asc, desc } from 'drizzle-orm';
import { z } from 'zod';
import { checkPermission } from '../middleware/check-permission';

const router = express.Router();

// Get all CMS pages (with permissions check)
router.get('/', checkPermission('feature' as const, 'manage-cms'), async (req, res) => {
  try {
    const pages = await db.query.cmsPages.findMany({
      with: {
        permissions: true,
        creator: {
          columns: {
            id: true,
            username: true,
            avatarUrl: true
          }
        }
      },
      orderBy: [asc(cmsPages.title)]
    });
    
    res.json(pages);
  } catch (error) {
    console.error('Error fetching CMS pages:', error);
    res.status(500).json({ error: 'Failed to fetch CMS pages' });
  }
});

// Get CMS page by ID (with permissions check)
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    
    const page = await db.query.cmsPages.findFirst({
      where: eq(cmsPages.id, id),
      with: {
        permissions: true,
        creator: {
          columns: {
            id: true,
            username: true,
            avatarUrl: true
          }
        }
      }
    });
    
    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Check if the user has permission to view this page
    const userRole = req.user?.isAdmin ? 'admin' : req.user ? 'user' : 'guest';
    
    if (
      (userRole === 'admin' && !page.permissions.adminAccess) ||
      (userRole === 'user' && !page.permissions.userAccess) ||
      (userRole === 'guest' && !page.permissions.guestAccess)
    ) {
      return res.status(403).json({ error: 'You do not have permission to view this page' });
    }
    
    res.json(page);
  } catch (error) {
    console.error('Error fetching CMS page:', error);
    res.status(500).json({ error: 'Failed to fetch CMS page' });
  }
});

// Get CMS page by slug (public route)
router.get('/by-slug/:slug', async (req, res) => {
  try {
    const slug = req.params.slug;
    
    const page = await db.query.cmsPages.findFirst({
      where: eq(cmsPages.slug, slug),
      with: {
        permissions: true,
        creator: {
          columns: {
            id: true,
            username: true,
            avatarUrl: true
          }
        }
      }
    });
    
    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Check if the page is active
    if (!page.isActive) {
      return res.status(404).json({ error: 'Page not found or not active' });
    }
    
    // Check if the user has permission to view this page
    const userRole = req.user?.isAdmin ? 'admin' : req.user ? 'user' : 'guest';
    
    if (
      (userRole === 'admin' && !page.permissions.adminAccess) ||
      (userRole === 'user' && !page.permissions.userAccess) ||
      (userRole === 'guest' && !page.permissions.guestAccess)
    ) {
      return res.status(403).json({ error: 'You do not have permission to view this page' });
    }
    
    res.json(page);
  } catch (error) {
    console.error('Error fetching CMS page by slug:', error);
    res.status(500).json({ error: 'Failed to fetch CMS page' });
  }
});

// Create a new CMS page (with permissions check)
router.post('/', checkPermission('feature', 'manage-cms'), async (req, res) => {
  try {
    // Validate the incoming data
    const pageData = insertCmsPageSchema.parse(req.body);
    
    // Generate slug if not provided
    if (!pageData.slug) {
      pageData.slug = pageData.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    }
    
    // Check if slug already exists
    const existingPage = await db.query.cmsPages.findFirst({
      where: eq(cmsPages.slug, pageData.slug)
    });
    
    if (existingPage) {
      return res.status(400).json({ error: 'A page with this slug already exists' });
    }
    
    // Create the page
    const [newPage] = await db.insert(cmsPages).values({
      ...pageData,
      createdBy: req.user!.id,
    }).returning();
    
    // Create default permissions for the page
    const permissionsData = req.body.permissions || {
      adminAccess: true,
      creatorAccess: false,
      userAccess: false,
      guestAccess: false
    };
    
    const [newPermissions] = await db.insert(cmsPagePermissions).values({
      pageId: newPage.id,
      adminAccess: permissionsData.adminAccess,
      creatorAccess: permissionsData.creatorAccess,
      userAccess: permissionsData.userAccess,
      guestAccess: permissionsData.guestAccess
    }).returning();
    
    // Return the created page with its permissions
    res.status(201).json({
      ...newPage,
      permissions: newPermissions
    });
  } catch (error) {
    console.error('Error creating CMS page:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid page data', details: error.format() });
    }
    res.status(500).json({ error: 'Failed to create CMS page' });
  }
});

// Update a CMS page (with permissions check)
router.put('/:id', checkPermission('feature', 'manage-cms'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    
    // Check if page exists
    const existingPage = await db.query.cmsPages.findFirst({
      where: eq(cmsPages.id, id)
    });
    
    if (!existingPage) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Validate the incoming data
    const pageData = insertCmsPageSchema.parse(req.body);
    
    // If slug is changing, check if it already exists
    if (pageData.slug !== existingPage.slug) {
      const slugExists = await db.query.cmsPages.findFirst({
        where: and(
          eq(cmsPages.slug, pageData.slug),
          eq(cmsPages.id, id, true) // Not the current page
        )
      });
      
      if (slugExists) {
        return res.status(400).json({ error: 'A page with this slug already exists' });
      }
    }
    
    // Update the page
    const [updatedPage] = await db.update(cmsPages)
      .set({
        ...pageData,
        updatedAt: new Date()
      })
      .where(eq(cmsPages.id, id))
      .returning();
    
    // Update permissions if provided
    if (req.body.permissions) {
      const permissionsData = req.body.permissions;
      
      await db.update(cmsPagePermissions)
        .set({
          adminAccess: permissionsData.adminAccess,
          creatorAccess: permissionsData.creatorAccess,
          userAccess: permissionsData.userAccess,
          guestAccess: permissionsData.guestAccess,
          updatedAt: new Date()
        })
        .where(eq(cmsPagePermissions.pageId, id));
    }
    
    // Get the updated page with permissions
    const fullUpdatedPage = await db.query.cmsPages.findFirst({
      where: eq(cmsPages.id, id),
      with: {
        permissions: true,
        creator: {
          columns: {
            id: true,
            username: true,
            avatarUrl: true
          }
        }
      }
    });
    
    res.json(fullUpdatedPage);
  } catch (error) {
    console.error('Error updating CMS page:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid page data', details: error.format() });
    }
    res.status(500).json({ error: 'Failed to update CMS page' });
  }
});

// Delete a CMS page (with permissions check)
router.delete('/:id', checkPermission('feature', 'manage-cms'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    
    // Check if page exists
    const existingPage = await db.query.cmsPages.findFirst({
      where: eq(cmsPages.id, id)
    });
    
    if (!existingPage) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Delete the page (permissions will be cascaded)
    await db.delete(cmsPages).where(eq(cmsPages.id, id));
    
    res.json({ success: true, message: 'Page deleted successfully' });
  } catch (error) {
    console.error('Error deleting CMS page:', error);
    res.status(500).json({ error: 'Failed to delete CMS page' });
  }
});

export default router;