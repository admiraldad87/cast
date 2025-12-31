import { Router } from 'express';
import { db } from '../../db.js';
import { sql } from 'drizzle-orm';
import { requireAuth } from '../../middleware/session-auth';

const router = Router();

// Apply authentication to all routes
router.use(requireAuth);

// Get all tables and their metadata
router.get('/tables', async (req, res) => {
  try {
    // Get table names and row counts
    const tablesQuery = sql`
      SELECT
        schemaname,
        tablename,
        n_tup_ins - n_tup_del as row_count
      FROM pg_stat_user_tables
      WHERE schemaname = 'public'
      ORDER BY tablename;
    `;

    const tablesResult = await db.execute(tablesQuery);

    const tables = await Promise.all(
      tablesResult.rows.map(async (table: any) => {
        // Get column information for each table
        const columnsQuery = sql`
          SELECT
            column_name,
            data_type,
            is_nullable,
            column_default,
            CASE WHEN pk.column_name IS NOT NULL THEN true ELSE false END as is_primary
          FROM information_schema.columns c
          LEFT JOIN (
            SELECT ku.column_name
            FROM information_schema.table_constraints AS tc
            INNER JOIN information_schema.key_column_usage AS ku
            ON tc.constraint_type = 'PRIMARY KEY'
            AND tc.constraint_name = ku.constraint_name
            AND tc.table_name = ${table.tablename}
            AND ku.table_name = ${table.tablename}
          ) pk ON c.column_name = pk.column_name
          WHERE c.table_name = ${table.tablename}
          AND c.table_schema = 'public'
          ORDER BY c.ordinal_position;
        `;

        const columnsResult = await db.execute(columnsQuery);

        return {
          name: table.tablename,
          rowCount: parseInt(table.row_count) || 0,
          columns: columnsResult.rows.map((col: any) => ({
            name: col.column_name,
            type: col.data_type,
            nullable: col.is_nullable === 'YES',
            primary: col.is_primary
          }))
        };
      })
    );

    res.json({ success: true, tables });
  } catch (error) {
    console.error('Error fetching tables:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch database tables'
    });
  }
});

// Execute SQL query
router.post('/query', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query is required'
      });
    }

    // Basic security check - only allow SELECT queries for safety
    const upperQuery = query.trim().toUpperCase();
    if (!upperQuery.startsWith('SELECT')) {
      return res.status(400).json({
        success: false,
        error: 'Only SELECT queries are allowed for safety'
      });
    }

    const result = await db.execute(sql.raw(query));

    // Convert result to our expected format
    const columns = result.fields?.map(field => field.name) || [];
    const rows = result.rows || [];
    const rowCount = rows.length;

    res.json({
      success: true,
      columns,
      rows,
      rowCount
    });
  } catch (error: any) {
    console.error('Query execution error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Query execution failed'
    });
  }
});

// Update a row in a table
router.post('/update', async (req, res) => {
  try {
    const { table, id, updates } = req.body;

    if (!table || !id || !updates) {
      return res.status(400).json({
        success: false,
        error: 'Table, id, and updates are required'
      });
    }

    // Build dynamic update query
    const setParts = Object.keys(updates).map(key => `${key} = ?`);
    const values = Object.values(updates);
    values.push(id); // Add id for WHERE clause

    const updateQuery = sql`
      UPDATE ${sql.identifier(table)}
      SET ${sql.raw(setParts.join(', '))}
      WHERE id = ?
    `;

    await db.execute(updateQuery);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Update error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Update failed'
    });
  }
});

// Delete a row from a table
router.post('/delete', async (req, res) => {
  try {
    const { table, id } = req.body;

    if (!table || !id) {
      return res.status(400).json({
        success: false,
        error: 'Table and id are required'
      });
    }

    const deleteQuery = sql`
      DELETE FROM ${sql.identifier(table)}
      WHERE id = ${id}
    `;

    await db.execute(deleteQuery);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Delete error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Delete failed'
    });
  }
});

export default router;