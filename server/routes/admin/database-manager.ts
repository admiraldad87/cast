import { Router } from 'express';
import { db } from '../../db.js';
import { sql, eq, and, or, like, desc } from 'drizzle-orm';
import * as schema from '../../../shared/schema.js';

const router = Router();

// Get table data with pagination and search
router.get('/database', async (req, res) => {
  try {
    const { table, page = 1, limit = 50, search = '' } = req.query;
    const tableName = table as string;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const searchTerm = search as string;

    if (!tableName) {
      return res.status(400).json({ error: 'Table name required' });
    }

    // Get table schema info
    const tableSchema = (schema as any)[tableName];
    if (!tableSchema) {
      return res.status(404).json({ error: 'Table not found' });
    }

    // Build query
    let query = db.select().from(tableSchema);
    let countQuery = db.select({ count: sql`count(*)` }).from(tableSchema);

    // Add search filter if provided
    if (searchTerm) {
      const searchConditions = [];
      // Get text/varchar columns for searching
      const columns = Object.keys(tableSchema);
      for (const column of columns) {
        if (column.includes('name') || column.includes('title') || column.includes('description') || column.includes('email')) {
          searchConditions.push(like((tableSchema as any)[column], `%${searchTerm}%`));
        }
      }
      if (searchConditions.length > 0) {
        query = query.where(or(...searchConditions));
        countQuery = countQuery.where(or(...searchConditions));
      }
    }

    // Get total count
    const countResult = await countQuery;
    const totalCount = countResult[0].count;

    // Add pagination
    const offset = (pageNum - 1) * limitNum;
    query = query.limit(limitNum).offset(offset);

    // Execute query
    const rows = await query;

    // Get column information
    const columns = Object.keys(tableSchema).map(key => ({
      name: key,
      type: 'text', // Simplified for now
      nullable: true // Simplified for now
    }));

    res.json({
      columns,
      rows,
      totalCount,
      currentPage: pageNum,
      pageSize: limitNum
    });

  } catch (error) {
    console.error('Database query error:', error);
    res.status(500).json({ error: 'Failed to query database' });
  }
});

// Update a row
router.put('/database/:table/:id', async (req, res) => {
  try {
    const { table, id } = req.params;
    const updates = req.body;

    const tableSchema = (schema as any)[table];
    if (!tableSchema) {
      return res.status(404).json({ error: 'Table not found' });
    }

    // Remove id from updates to avoid conflicts
    delete updates.id;

    await db
      .update(tableSchema)
      .set(updates)
      .where(eq(tableSchema.id, parseInt(id)));

    res.json({ success: true });

  } catch (error) {
    console.error('Database update error:', error);
    res.status(500).json({ error: 'Failed to update record' });
  }
});

// Delete a row
router.delete('/database/:table/:id', async (req, res) => {
  try {
    const { table, id } = req.params;

    const tableSchema = (schema as any)[table];
    if (!tableSchema) {
      return res.status(404).json({ error: 'Table not found' });
    }

    await db
      .delete(tableSchema)
      .where(eq(tableSchema.id, parseInt(id)));

    res.json({ success: true });

  } catch (error) {
    console.error('Database delete error:', error);
    res.status(500).json({ error: 'Failed to delete record' });
  }
});

// Get table statistics
router.get('/database/stats', async (req, res) => {
  try {
    const tables = [
      'lures', 'lure_sources', 'lure_prices', 'lure_price_history',
      'lure_price_alerts', 'lure_reviews', 'source_api_logs',
      'users', 'weather_alerts', 'bass_coins_transactions'
    ];

    const stats = {};

    for (const tableName of tables) {
      const tableSchema = (schema as any)[tableName];
      if (tableSchema) {
        const result = await db.select({ count: sql`count(*)` }).from(tableSchema);
        stats[tableName] = result[0].count;
      }
    }

    res.json(stats);

  } catch (error) {
    console.error('Database stats error:', error);
    res.status(500).json({ error: 'Failed to get statistics' });
  }
});

export default router;