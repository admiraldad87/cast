import { Router } from "express";
import { db } from "../db";
import { requireAuth } from '../middleware/session-auth';
import { eq, and, sql } from "drizzle-orm";
import pg from 'pg';
const { Pool } = pg;

const router = Router();

// Create a dedicated PostgreSQL client for raw queries
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Get user's price alerts
router.get('/api/lure-price-alerts', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const query = `
      SELECT 
        lpa.*,
        l.name as lure_name,
        l.brand as lure_brand,
        l.image_url as lure_image,
        COALESCE(MIN(lp.price), 0) as current_min_price
      FROM lure_price_alerts lpa
      JOIN lures l ON lpa.lure_id = l.id
      LEFT JOIN lure_prices lp ON l.id = lp.lure_id AND lp.is_in_stock = true
      WHERE lpa.user_id = $1 AND lpa.is_active = true
      GROUP BY lpa.id, l.name, l.brand, l.image_url
      ORDER BY lpa.created_at DESC
    `;

    const result = await pool.query(query, [userId]);
    res.json({ alerts: result.rows });
  } catch (error) {
    console.error('Error fetching price alerts:', error);
    res.status(500).json({ error: 'Failed to fetch price alerts' });
  }
});

// Create a new price alert
router.post('/api/lure-price-alerts', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { lure_id, target_price, alert_type = 'below' } = req.body;

    if (!lure_id || !target_price) {
      return res.status(400).json({ error: 'Lure ID and target price are required' });
    }

    // Check if alert already exists for this user and lure
    const existingAlert = await pool.query(`
      SELECT id FROM lure_price_alerts 
      WHERE user_id = $1 AND lure_id = $2 AND is_active = true
    `, [userId, lure_id]);

    if (existingAlert.rows.length > 0) {
      return res.status(400).json({ error: 'Price alert already exists for this lure' });
    }

    const insertQuery = `
      INSERT INTO lure_price_alerts (user_id, lure_id, target_price, alert_type, is_active, created_at)
      VALUES ($1, $2, $3, $4, true, NOW())
      RETURNING *
    `;

    const result = await pool.query(insertQuery, [userId, lure_id, target_price, alert_type]);
    
    res.status(201).json({ 
      message: 'Price alert created successfully',
      alert: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating price alert:', error);
    res.status(500).json({ error: 'Failed to create price alert' });
  }
});

// Update a price alert
router.put('/api/lure-price-alerts/:alertId', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const { alertId } = req.params;
    const { targetPrice, alertType, isActive } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const updateQuery = `
      UPDATE lure_price_alerts 
      SET target_price = COALESCE($1, target_price),
          alert_type = COALESCE($2, alert_type),
          is_active = COALESCE($3, is_active),
          notification_sent = false
      WHERE id = $4 AND user_id = $5
      RETURNING *
    `;

    const result = await pool.query(updateQuery, [targetPrice, alertType, isActive, alertId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Price alert not found' });
    }

    res.json({ 
      message: 'Price alert updated successfully',
      alert: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating price alert:', error);
    res.status(500).json({ error: 'Failed to update price alert' });
  }
});

// Delete a price alert
router.delete('/api/lure-price-alerts/:alertId', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const { alertId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const deleteQuery = `
      DELETE FROM lure_price_alerts 
      WHERE id = $1 AND user_id = $2
      RETURNING *
    `;

    const result = await pool.query(deleteQuery, [alertId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Price alert not found' });
    }

    res.json({ message: 'Price alert deleted successfully' });
  } catch (error) {
    console.error('Error deleting price alert:', error);
    res.status(500).json({ error: 'Failed to delete price alert' });
  }
});



// Check and trigger price alerts (internal endpoint for cron jobs)
router.post('/api/lure-price-alerts/check', async (req, res) => {
  try {
    console.log('🔔 Checking price alerts...');

    const alertsQuery = `
      SELECT 
        lpa.*,
        l.name as lure_name,
        l.brand as lure_brand,
        u.username,
        u.email,
        MIN(lp.price) as current_min_price
      FROM lure_price_alerts lpa
      JOIN lures l ON lpa.lure_id = l.id
      JOIN users u ON lpa.user_id = u.id
      JOIN lure_prices lp ON l.id = lp.lure_id AND lp.is_in_stock = true
      WHERE lpa.is_active = true AND lpa.notification_sent = false
      GROUP BY lpa.id, l.name, l.brand, u.username, u.email
      HAVING (
        (lpa.alert_type = 'below' AND MIN(lp.price) <= lpa.target_price) OR
        (lpa.alert_type = 'above' AND MIN(lp.price) >= lpa.target_price)
      )
    `;

    const result = await pool.query(alertsQuery);
    const triggeredAlerts = result.rows;

    console.log(`Found ${triggeredAlerts.length} triggered alerts`);

    // Update triggered alerts
    for (const alert of triggeredAlerts) {
      await pool.query(`
        UPDATE lure_price_alerts 
        SET notification_sent = true, triggered_at = NOW()
        WHERE id = $1
      `, [alert.id]);

      console.log(`📧 Price alert triggered for ${alert.username}: ${alert.lure_name} is now $${alert.current_min_price} (target: ${alert.alert_type} $${alert.target_price})`);
    }

    res.json({ 
      message: `Checked price alerts, ${triggeredAlerts.length} alerts triggered`,
      triggeredAlerts: triggeredAlerts.length 
    });
  } catch (error) {
    console.error('Error checking price alerts:', error);
    res.status(500).json({ error: 'Failed to check price alerts' });
  }
});

export default router;