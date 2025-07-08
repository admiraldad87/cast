import { Router, Request, Response } from 'express';
import { db } from '../db';
import { checkPermission } from '../middleware/check-permission';
import { 
  cmsPages, 
  cmsPageMetadata, 
  cmsPagePermissions,
  cmsPageRevisions,
  insertCmsPageSchema,
  insertCmsPageMetadataSchema,
  insertCmsPagePermissionsSchema,
  insertCmsPageRevisionSchema
} from '@shared/schema';
import { eq, like, desc, and, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';

const router = Router();

// Schema for creating a page with all related data
const createPageSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, {
    message: "Slug can only contain lowercase letters, numbers, and hyphens"
  }),
  description: z.string().optional(),
  content: z.string().optional(),
  isActive: z.boolean().default(true),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  pageBlocks: z.array(z.any()).optional(),
  publishedAt: z.string().optional(),
  expiresAt: z.string().optional(),
  permissions: z.object({
    adminAccess: z.boolean().default(true),
    creatorAccess: z.boolean().default(false),
    userAccess: z.boolean().default(false),
    guestAccess: z.boolean().default(false),
  }),
  metadata: z.object({
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    metaKeywords: z.string().optional(),
    ogTitle: z.string().optional(),
    ogDescription: z.string().optional(),
    ogImage: z.string().optional(),
    twitterTitle: z.string().optional(),
    twitterDescription: z.string().optional(),
    twitterImage: z.string().optional(),
    canonicalUrl: z.string().optional(),
    structuredData: z.any().optional(),
  }).optional(),
});

// GET /api/cms
// List all pages
router.get('/', async (req: Request, res: Response) => {
  try {
    const { search, status, limit = 20, offset = 0 } = req.query;
    
    let query = db.select({
      id: cmsPages.id,
      title: cmsPages.title,
      slug: cmsPages.slug,
      description: cmsPages.description,
      status: cmsPages.status,
      isActive: cmsPages.isActive,
      createdAt: cmsPages.createdAt,
      updatedAt: cmsPages.updatedAt,
      viewCount: cmsPages.viewCount,
      publishedAt: cmsPages.publishedAt,
      expiresAt: cmsPages.expiresAt,
    }).from(cmsPages)
    .orderBy(desc(cmsPages.updatedAt));
    
    if (search) {
      query = query.where(
        like(cmsPages.title, `%${search}%`)
      );
    }
    
    if (status) {
      query = query.where(
        eq(cmsPages.status, status as string)
      );
    }
    
    // Apply pagination
    query = query.limit(Number(limit)).offset(Number(offset));
    
    const pages = await query;
    
    // Get total count for pagination
    const [{ count }] = await db.select({
      count: sql<number>`count(*)`,
    }).from(cmsPages);
    
    return res.json({ 
      pages, 
      pagination: {
        total: count,
        limit: Number(limit),
        offset: Number(offset),
      } 
    });
  } catch (error) {
    console.error('Error fetching CMS pages:', error);
    return res.status(500).json({ error: 'Failed to fetch CMS pages' });
  }
});

// GET /api/cms/:id
// Get a page by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const [page] = await db.select().from(cmsPages)
      .where(eq(cmsPages.id, parseInt(id)));
    
    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Get page permissions
    const [permissions] = await db.select().from(cmsPagePermissions)
      .where(eq(cmsPagePermissions.pageId, page.id));
    
    // Get page metadata
    const [metadata] = await db.select().from(cmsPageMetadata)
      .where(eq(cmsPageMetadata.pageId, page.id));
    
    // Check if user has access to this page
    const userIsAuthenticated = req.isAuthenticated();
    const userIsAdmin = userIsAuthenticated && req.user?.isAdmin;
    const userIsCreator = userIsAuthenticated && req.user?.role === 'creator';
    
    if (
      !userIsAdmin && 
      !page.isActive && 
      !(permissions?.guestAccess || 
        (userIsAuthenticated && permissions?.userAccess) ||
        (userIsCreator && permissions?.creatorAccess))
    ) {
      return res.status(403).json({ error: 'You do not have permission to view this page' });
    }
    
    return res.json({
      ...page,
      permissions,
      metadata
    });
  } catch (error) {
    console.error('Error fetching CMS page:', error);
    return res.status(500).json({ error: 'Failed to fetch CMS page' });
  }
});

// GET /api/cms/slug?slug=xxx
// Alternative convenience route to get a page by slug via query parameter
router.get('/slug', async (req: Request, res: Response) => {
  try {
    const { slug } = req.query;
    
    if (!slug || typeof slug !== 'string') {
      return res.status(400).json({ error: 'Slug parameter is required' });
    }
    
    const pages = await db.select().from(cmsPages)
      .where(eq(cmsPages.slug, slug));
    
    const [page] = pages;
    
    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Get page permissions
    const [permissions] = await db.select().from(cmsPagePermissions)
      .where(eq(cmsPagePermissions.pageId, page.id));
    
    // Get page metadata
    const [metadata] = await db.select().from(cmsPageMetadata)
      .where(eq(cmsPageMetadata.pageId, page.id));
    
    // Check if user has access to this page
    const userIsAuthenticated = req.isAuthenticated();
    const userIsAdmin = userIsAuthenticated && req.user?.isAdmin;
    const userIsCreator = userIsAuthenticated && req.user?.role === 'creator';
    
    if (
      !userIsAdmin && 
      !page.isActive && 
      !(permissions?.guestAccess || 
        (userIsAuthenticated && permissions?.userAccess) ||
        (userIsCreator && permissions?.creatorAccess))
    ) {
      return res.status(403).json({ error: 'You do not have permission to view this page' });
    }
    
    // Update view count if not admin or creator
    if (!userIsAdmin && !userIsCreator) {
      await db.update(cmsPages)
        .set({ 
          viewCount: (page.viewCount || 0) + 1,
          lastViewedAt: new Date()
        })
        .where(eq(cmsPages.id, page.id));
    }
    
    return res.json({
      ...page,
      permissions,
      metadata
    });
  } catch (error) {
    console.error('Error fetching CMS page by slug:', error);
    return res.status(500).json({ error: 'Failed to fetch CMS page' });
  }
});

// GET /api/cms/slug/:slug
// Get a page by slug
router.get('/slug/:slug', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    
    const pages = await db.select().from(cmsPages)
      .where(eq(cmsPages.slug, slug));
      
    const [page] = pages;
    
    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Get page permissions
    const [permissions] = await db.select().from(cmsPagePermissions)
      .where(eq(cmsPagePermissions.pageId, page.id));
    
    // Get page metadata
    const [metadata] = await db.select().from(cmsPageMetadata)
      .where(eq(cmsPageMetadata.pageId, page.id));
    
    // Check if user has access to this page
    const userIsAuthenticated = req.isAuthenticated();
    const userIsAdmin = userIsAuthenticated && req.user?.isAdmin;
    const userIsCreator = userIsAuthenticated && req.user?.role === 'creator';
    
    if (
      !userIsAdmin && 
      !page.isActive && 
      !(permissions?.guestAccess || 
        (userIsAuthenticated && permissions?.userAccess) ||
        (userIsCreator && permissions?.creatorAccess))
    ) {
      return res.status(403).json({ error: 'You do not have permission to view this page' });
    }
    
    // Update view count if not admin or creator
    if (!userIsAdmin && !userIsCreator) {
      await db.update(cmsPages)
        .set({ 
          viewCount: (page.viewCount || 0) + 1,
          lastViewedAt: new Date()
        })
        .where(eq(cmsPages.id, page.id));
    }
    
    return res.json({
      ...page,
      permissions,
      metadata
    });
  } catch (error) {
    console.error('Error fetching CMS page by slug:', error);
    return res.status(500).json({ error: 'Failed to fetch CMS page' });
  }
});

// POST /api/cms
// Create a new page
router.post('/', checkPermission('feature', 'manage-cms'), async (req: Request, res: Response) => {
  try {
    const validatedData = createPageSchema.parse(req.body);
    
    // Start a transaction to ensure all related records are created
    const result = await db.transaction(async (tx) => {
      // Create the page
      const [page] = await tx.insert(cmsPages)
        .values({
          title: validatedData.title,
          slug: validatedData.slug,
          description: validatedData.description,
          content: validatedData.content,
          isActive: validatedData.isActive,
          status: validatedData.status,
          pageBlocks: validatedData.pageBlocks ? JSON.stringify(validatedData.pageBlocks) : null,
          publishedAt: validatedData.publishedAt ? new Date(validatedData.publishedAt) : null,
          expiresAt: validatedData.expiresAt ? new Date(validatedData.expiresAt) : null,
          createdBy: req.user?.id || 0, // Default to 0 if user is not authenticated (should not happen due to permission check)
          updatedBy: req.user?.id || 0,
        })
        .returning();
      
      // Create page permissions
      await tx.insert(cmsPagePermissions)
        .values({
          pageId: page.id,
          adminAccess: validatedData.permissions.adminAccess,
          creatorAccess: validatedData.permissions.creatorAccess,
          userAccess: validatedData.permissions.userAccess,
          guestAccess: validatedData.permissions.guestAccess,
        });
      
      // Create page metadata if provided
      if (validatedData.metadata) {
        await tx.insert(cmsPageMetadata)
          .values({
            pageId: page.id,
            metaTitle: validatedData.metadata.metaTitle,
            metaDescription: validatedData.metadata.metaDescription,
            metaKeywords: validatedData.metadata.metaKeywords,
            ogTitle: validatedData.metadata.ogTitle,
            ogDescription: validatedData.metadata.ogDescription,
            ogImage: validatedData.metadata.ogImage,
            twitterTitle: validatedData.metadata.twitterTitle,
            twitterDescription: validatedData.metadata.twitterDescription,
            twitterImage: validatedData.metadata.twitterImage,
            canonicalUrl: validatedData.metadata.canonicalUrl,
            structuredData: validatedData.metadata.structuredData ? JSON.stringify(validatedData.metadata.structuredData) : null,
          });
      }
      
      // Create initial revision
      await tx.insert(cmsPageRevisions)
        .values({
          pageId: page.id,
          title: validatedData.title,
          description: validatedData.description,
          content: validatedData.content,
          pageBlocks: validatedData.pageBlocks ? JSON.stringify(validatedData.pageBlocks) : null,
          revisionNumber: 1,
          createdBy: req.user?.id || 0,
          comment: 'Initial version',
        });
      
      return page;
    });
    
    return res.status(201).json(result);
  } catch (error) {
    console.error('Error creating CMS page:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    return res.status(500).json({ error: 'Failed to create CMS page' });
  }
});

// PUT /api/cms/:id
// Update an existing page
router.put('/:id', checkPermission('feature', 'manage-cms'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = createPageSchema.parse(req.body);
    
    // Check if page exists
    const [existingPage] = await db.select().from(cmsPages)
      .where(eq(cmsPages.id, parseInt(id)));
    
    if (!existingPage) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Start a transaction to ensure all related records are updated
    const result = await db.transaction(async (tx) => {
      // Update the page
      const [updatedPage] = await tx.update(cmsPages)
        .set({
          title: validatedData.title,
          slug: validatedData.slug,
          description: validatedData.description,
          content: validatedData.content,
          isActive: validatedData.isActive,
          status: validatedData.status,
          pageBlocks: validatedData.pageBlocks ? JSON.stringify(validatedData.pageBlocks) : null,
          publishedAt: validatedData.publishedAt ? new Date(validatedData.publishedAt) : null,
          expiresAt: validatedData.expiresAt ? new Date(validatedData.expiresAt) : null,
          updatedBy: req.user.id,
          updatedAt: new Date(),
        })
        .where(eq(cmsPages.id, parseInt(id)))
        .returning();
      
      // Update page permissions
      await tx.update(cmsPagePermissions)
        .set({
          adminAccess: validatedData.permissions.adminAccess,
          creatorAccess: validatedData.permissions.creatorAccess,
          userAccess: validatedData.permissions.userAccess,
          guestAccess: validatedData.permissions.guestAccess,
          updatedAt: new Date(),
        })
        .where(eq(cmsPagePermissions.pageId, parseInt(id)));
      
      // Update or create page metadata
      const [existingMetadata] = await tx.select().from(cmsPageMetadata)
        .where(eq(cmsPageMetadata.pageId, parseInt(id)));
      
      if (validatedData.metadata) {
        if (existingMetadata) {
          await tx.update(cmsPageMetadata)
            .set({
              metaTitle: validatedData.metadata.metaTitle,
              metaDescription: validatedData.metadata.metaDescription,
              metaKeywords: validatedData.metadata.metaKeywords,
              ogTitle: validatedData.metadata.ogTitle,
              ogDescription: validatedData.metadata.ogDescription,
              ogImage: validatedData.metadata.ogImage,
              twitterTitle: validatedData.metadata.twitterTitle,
              twitterDescription: validatedData.metadata.twitterDescription,
              twitterImage: validatedData.metadata.twitterImage,
              canonicalUrl: validatedData.metadata.canonicalUrl,
              structuredData: validatedData.metadata.structuredData ? JSON.stringify(validatedData.metadata.structuredData) : null,
              updatedAt: new Date(),
            })
            .where(eq(cmsPageMetadata.id, existingMetadata.id));
        } else {
          await tx.insert(cmsPageMetadata)
            .values({
              pageId: parseInt(id),
              metaTitle: validatedData.metadata.metaTitle,
              metaDescription: validatedData.metadata.metaDescription,
              metaKeywords: validatedData.metadata.metaKeywords,
              ogTitle: validatedData.metadata.ogTitle,
              ogDescription: validatedData.metadata.ogDescription,
              ogImage: validatedData.metadata.ogImage,
              twitterTitle: validatedData.metadata.twitterTitle,
              twitterDescription: validatedData.metadata.twitterDescription,
              twitterImage: validatedData.metadata.twitterImage,
              canonicalUrl: validatedData.metadata.canonicalUrl,
              structuredData: validatedData.metadata.structuredData ? JSON.stringify(validatedData.metadata.structuredData) : null,
            });
        }
      }
      
      // Get the latest revision number
      const [latestRevision] = await tx.select()
        .from(cmsPageRevisions)
        .where(eq(cmsPageRevisions.pageId, parseInt(id)))
        .orderBy(desc(cmsPageRevisions.revisionNumber))
        .limit(1);
      
      const newRevisionNumber = latestRevision ? latestRevision.revisionNumber + 1 : 1;
      
      // Create a new revision
      await tx.insert(cmsPageRevisions)
        .values({
          pageId: parseInt(id),
          title: validatedData.title,
          description: validatedData.description,
          content: validatedData.content,
          pageBlocks: validatedData.pageBlocks ? JSON.stringify(validatedData.pageBlocks) : null,
          revisionNumber: newRevisionNumber,
          createdBy: req.user.id,
          comment: req.body.revisionComment || `Revision ${newRevisionNumber}`,
        });
      
      return updatedPage;
    });
    
    return res.json(result);
  } catch (error) {
    console.error('Error updating CMS page:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    return res.status(500).json({ error: 'Failed to update CMS page' });
  }
});

// DELETE /api/cms/:id
// Delete a page
router.delete('/:id', checkPermission('feature', 'manage-cms'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Check if page exists
    const [existingPage] = await db.select().from(cmsPages)
      .where(eq(cmsPages.id, parseInt(id)));
    
    if (!existingPage) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    // Start a transaction to ensure all related records are deleted
    await db.transaction(async (tx) => {
      // Delete page metadata
      await tx.delete(cmsPageMetadata)
        .where(eq(cmsPageMetadata.pageId, parseInt(id)));
      
      // Delete page permissions
      await tx.delete(cmsPagePermissions)
        .where(eq(cmsPagePermissions.pageId, parseInt(id)));
      
      // Delete page revisions
      await tx.delete(cmsPageRevisions)
        .where(eq(cmsPageRevisions.pageId, parseInt(id)));
      
      // Delete the page
      await tx.delete(cmsPages)
        .where(eq(cmsPages.id, parseInt(id)));
    });
    
    return res.status(204).send();
  } catch (error) {
    console.error('Error deleting CMS page:', error);
    return res.status(500).json({ error: 'Failed to delete CMS page' });
  }
});

// GET /api/cms/:id/revisions
// Get revisions for a page
router.get('/:id/revisions', checkPermission('feature', 'manage-cms'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const revisions = await db.select().from(cmsPageRevisions)
      .where(eq(cmsPageRevisions.pageId, parseInt(id)))
      .orderBy(desc(cmsPageRevisions.revisionNumber));
    
    return res.json(revisions);
  } catch (error) {
    console.error('Error fetching CMS page revisions:', error);
    return res.status(500).json({ error: 'Failed to fetch CMS page revisions' });
  }
});

// GET /api/cms/:id/revisions/:revisionId
// Get a specific revision
router.get('/:id/revisions/:revisionId', checkPermission('feature', 'manage-cms'), async (req: Request, res: Response) => {
  try {
    const { id, revisionId } = req.params;
    
    const [revision] = await db.select().from(cmsPageRevisions)
      .where(
        and(
          eq(cmsPageRevisions.pageId, parseInt(id)),
          eq(cmsPageRevisions.id, parseInt(revisionId))
        )
      );
    
    if (!revision) {
      return res.status(404).json({ error: 'Revision not found' });
    }
    
    return res.json(revision);
  } catch (error) {
    console.error('Error fetching CMS page revision:', error);
    return res.status(500).json({ error: 'Failed to fetch CMS page revision' });
  }
});

// POST /api/cms/:id/restore/:revisionId
// Restore a page to a specific revision
router.post('/:id/restore/:revisionId', checkPermission('feature', 'manage-cms'), async (req: Request, res: Response) => {
  try {
    const { id, revisionId } = req.params;
    
    // Check if page and revision exist
    const [existingPage] = await db.select().from(cmsPages)
      .where(eq(cmsPages.id, parseInt(id)));
    
    if (!existingPage) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    const [revision] = await db.select().from(cmsPageRevisions)
      .where(
        and(
          eq(cmsPageRevisions.pageId, parseInt(id)),
          eq(cmsPageRevisions.id, parseInt(revisionId))
        )
      );
    
    if (!revision) {
      return res.status(404).json({ error: 'Revision not found' });
    }
    
    // Start a transaction to ensure all related records are updated
    const result = await db.transaction(async (tx) => {
      // Update the page with revision data
      const [updatedPage] = await tx.update(cmsPages)
        .set({
          title: revision.title,
          description: revision.description,
          content: revision.content,
          pageBlocks: revision.pageBlocks,
          updatedBy: req.user.id,
          updatedAt: new Date(),
        })
        .where(eq(cmsPages.id, parseInt(id)))
        .returning();
      
      // Mark revision as restored
      await tx.update(cmsPageRevisions)
        .set({
          restoredAt: new Date(),
          restoredBy: req.user.id,
        })
        .where(eq(cmsPageRevisions.id, parseInt(revisionId)));
      
      // Get the latest revision number
      const [latestRevision] = await tx.select()
        .from(cmsPageRevisions)
        .where(eq(cmsPageRevisions.pageId, parseInt(id)))
        .orderBy(desc(cmsPageRevisions.revisionNumber))
        .limit(1);
      
      const newRevisionNumber = latestRevision ? latestRevision.revisionNumber + 1 : 1;
      
      // Create a new revision based on the restored version
      await tx.insert(cmsPageRevisions)
        .values({
          pageId: parseInt(id),
          title: revision.title,
          description: revision.description,
          content: revision.content,
          pageBlocks: revision.pageBlocks,
          revisionNumber: newRevisionNumber,
          createdBy: req.user.id,
          comment: `Restored from revision ${revision.revisionNumber}`,
        });
      
      return updatedPage;
    });
    
    return res.json(result);
  } catch (error) {
    console.error('Error restoring CMS page revision:', error);
    return res.status(500).json({ error: 'Failed to restore CMS page revision' });
  }
});

export default router;