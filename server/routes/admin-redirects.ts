import { Router } from 'express';
import { db } from '../db-fixed';
import { redirects, insertRedirectSchema } from '../../shared/schema-redirects';
import { eq, desc, asc, sql } from 'drizzle-orm';
import { verifyToken } from '../jwt-auth';

const router = Router();

// Admin middleware - ensure user is authenticated and is admin
const requireAdmin = (req: any, res: any, next: any) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Get all redirects with pagination and filtering
router.get('/api/admin/redirects', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', status = 'all' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = db.select().from(redirects);

    // Apply filters
    if (search) {
      query = query.where(
        sql`${redirects.fromPath} ILIKE ${'%' + search + '%'} OR ${redirects.toPath} ILIKE ${'%' + search + '%'}`
      );
    }

    if (status === 'active') {
      query = query.where(eq(redirects.isActive, true));
    } else if (status === 'inactive') {
      query = query.where(eq(redirects.isActive, false));
    }

    const result = await query
      .orderBy(desc(redirects.updatedAt))
      .limit(Number(limit))
      .offset(offset);

    // Get total count for pagination
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(redirects);
    const total = totalResult[0]?.count || 0;

    res.json({
      redirects: result,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching redirects:', error);
    res.status(500).json({ error: 'Failed to fetch redirects' });
  }
});

// Get redirect statistics
router.get('/api/admin/redirects/stats', verifyToken, requireAdmin, async (req, res) => {
  try {
    const stats = await db.select({
      total: sql<number>`count(*)`,
      active: sql<number>`count(*) filter (where is_active = true)`,
      inactive: sql<number>`count(*) filter (where is_active = false)`,
      totalClicks: sql<number>`sum(click_count)`
    }).from(redirects);

    const topRedirects = await db.select({
      fromPath: redirects.fromPath,
      toPath: redirects.toPath,
      clickCount: redirects.clickCount
    })
    .from(redirects)
    .where(eq(redirects.isActive, true))
    .orderBy(desc(redirects.clickCount))
    .limit(10);

    res.json({
      stats: stats[0] || { total: 0, active: 0, inactive: 0, totalClicks: 0 },
      topRedirects
    });
  } catch (error) {
    console.error('Error fetching redirect stats:', error);
    res.status(500).json({ error: 'Failed to fetch redirect statistics' });
  }
});

// Create new redirect
router.post('/api/admin/redirects', verifyToken, requireAdmin, async (req, res) => {
  try {
    const validation = insertRedirectSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.issues 
      });
    }

    const data = validation.data;

    // Check if fromPath already exists
    const existing = await db.select().from(redirects)
      .where(eq(redirects.fromPath, data.fromPath))
      .limit(1);

    if (existing.length > 0) {
      return res.status(400).json({ 
        error: 'Redirect already exists for this path',
        existing: existing[0]
      });
    }

    // Ensure paths start with /
    if (!data.fromPath.startsWith('/')) {
      data.fromPath = '/' + data.fromPath;
    }
    if (!data.toPath.startsWith('/') && !data.toPath.startsWith('http')) {
      data.toPath = '/' + data.toPath;
    }

    const result = await db.insert(redirects).values({
      ...data,
      createdBy: req.user.id,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();

    res.status(201).json(result[0]);
  } catch (error) {
    console.error('Error creating redirect:', error);
    res.status(500).json({ error: 'Failed to create redirect' });
  }
});

// Update redirect
router.put('/api/admin/redirects/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const validation = insertRedirectSchema.partial().safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.issues 
      });
    }

    const data = validation.data;

    // Check if redirect exists
    const existing = await db.select().from(redirects)
      .where(eq(redirects.id, Number(id)))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Redirect not found' });
    }

    // If updating fromPath, check for conflicts
    if (data.fromPath) {
      const conflict = await db.select().from(redirects)
        .where(sql`${redirects.fromPath} = ${data.fromPath} AND ${redirects.id} != ${Number(id)}`)
        .limit(1);

      if (conflict.length > 0) {
        return res.status(400).json({ 
          error: 'Another redirect already exists for this path',
          conflict: conflict[0]
        });
      }

      // Ensure paths start with /
      if (!data.fromPath.startsWith('/')) {
        data.fromPath = '/' + data.fromPath;
      }
    }

    if (data.toPath && !data.toPath.startsWith('/') && !data.toPath.startsWith('http')) {
      data.toPath = '/' + data.toPath;
    }

    const result = await db.update(redirects)
      .set({
        ...data,
        updatedAt: new Date()
      })
      .where(eq(redirects.id, Number(id)))
      .returning();

    res.json(result[0]);
  } catch (error) {
    console.error('Error updating redirect:', error);
    res.status(500).json({ error: 'Failed to update redirect' });
  }
});

// Toggle redirect status
router.patch('/api/admin/redirects/:id/toggle', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await db.select().from(redirects)
      .where(eq(redirects.id, Number(id)))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Redirect not found' });
    }

    const result = await db.update(redirects)
      .set({
        isActive: !existing[0].isActive,
        updatedAt: new Date()
      })
      .where(eq(redirects.id, Number(id)))
      .returning();

    res.json(result[0]);
  } catch (error) {
    console.error('Error toggling redirect:', error);
    res.status(500).json({ error: 'Failed to toggle redirect' });
  }
});

// Delete redirect
router.delete('/api/admin/redirects/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await db.select().from(redirects)
      .where(eq(redirects.id, Number(id)))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Redirect not found' });
    }

    await db.delete(redirects).where(eq(redirects.id, Number(id)));

    res.json({ message: 'Redirect deleted successfully' });
  } catch (error) {
    console.error('Error deleting redirect:', error);
    res.status(500).json({ error: 'Failed to delete redirect' });
  }
});

// Bulk operations
router.post('/api/admin/redirects/bulk', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { action, ids } = req.body;

    if (!action || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'Invalid bulk operation request' });
    }

    let result;
    const numericIds = ids.map(id => Number(id));

    switch (action) {
      case 'activate':
        result = await db.update(redirects)
          .set({ isActive: true, updatedAt: new Date() })
          .where(sql`${redirects.id} = ANY(${numericIds})`)
          .returning();
        break;

      case 'deactivate':
        result = await db.update(redirects)
          .set({ isActive: false, updatedAt: new Date() })
          .where(sql`${redirects.id} = ANY(${numericIds})`)
          .returning();
        break;

      case 'delete':
        result = await db.delete(redirects)
          .where(sql`${redirects.id} = ANY(${numericIds})`)
          .returning();
        break;

      default:
        return res.status(400).json({ error: 'Invalid bulk action' });
    }

    res.json({ 
      message: `Bulk ${action} completed successfully`,
      affected: result.length 
    });
  } catch (error) {
    console.error('Error performing bulk operation:', error);
    res.status(500).json({ error: 'Failed to perform bulk operation' });
  }
});

export default router;