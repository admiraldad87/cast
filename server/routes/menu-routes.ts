import express from 'express';
import { db } from '../db-fixed';
import { sql } from 'drizzle-orm';

const router = express.Router();

// Get menu items by type
router.get('/menu', async (req, res) => {
  try {
    const { type } = req.query;
    const menuType = type as string || 'main';
    
    console.log(`Fetching menu items for type: ${menuType}`);
    
    const items = await db.execute(sql`
      SELECT * FROM menu_items 
      WHERE menu_type = ${menuType} AND active = true 
      ORDER BY "order"
    `);
    
    console.log(`Found ${items.rows.length} menu items for type ${menuType}`);
    res.json(items.rows);
  } catch (error) {
    console.error('Error fetching menu items:', error);
    res.status(500).json({ error: 'Failed to fetch menu items' });
  }
});

// Fallback route to seed default menu items if none exist
router.post('/menu/seed', async (req, res) => {
  try {
    const existingItems = await db.query.menuItems.findMany();
    
    if (existingItems.length === 0) {
      console.log('Seeding default menu items...');
      
      const defaultMenuItems = [
        // Main menu items
        { label: 'Home', url: '/', icon: 'Home', menuType: 'main', permissionLevel: 'guest', order: 1, active: true, parentId: null },
        { label: 'Creeks', url: '/creeks', icon: 'MapPin', menuType: 'main', permissionLevel: 'guest', order: 2, active: true, parentId: null },
        { label: 'Lures', url: '/lures', icon: 'Fish', menuType: 'main', permissionLevel: 'guest', order: 3, active: true, parentId: null },
        { label: 'Weather', url: '/weather', icon: 'Cloud', menuType: 'main', permissionLevel: 'guest', order: 4, active: true, parentId: null },
        { label: 'Casts', url: '/casts', icon: 'MessageSquare', menuType: 'main', permissionLevel: 'guest', order: 5, active: true, parentId: null },
        { label: 'Creators', url: '/creators', icon: 'Users', menuType: 'main', permissionLevel: 'guest', order: 6, active: true, parentId: null },
        { label: 'Tournaments', url: '/tournaments', icon: 'Trophy', menuType: 'main', permissionLevel: 'guest', order: 7, active: true, parentId: null },
        { label: 'StrikeTime', url: '/striketime', icon: 'Clock', menuType: 'main', permissionLevel: 'user', order: 8, active: true, parentId: null },
        { label: 'Bass Coins', url: '/bass-coins', icon: 'Coins', menuType: 'main', permissionLevel: 'user', order: 9, active: true, parentId: null },
        
        // Header menu items
        { label: 'Profile', url: '/profile', icon: 'User', menuType: 'header', permissionLevel: 'user', order: 1, active: true, parentId: null },
        { label: 'Notifications', url: '/notifications', icon: 'Bell', menuType: 'header', permissionLevel: 'user', order: 2, active: true, parentId: null },
        { label: 'Settings', url: '/notification-settings', icon: 'Settings', menuType: 'header', permissionLevel: 'user', order: 3, active: true, parentId: null },
      ];
      
      for (const item of defaultMenuItems) {
        await db.insert(menuItems).values(item);
      }
      
      console.log(`Seeded ${defaultMenuItems.length} default menu items`);
      res.json({ message: 'Menu items seeded successfully' });
    } else {
      res.json({ message: 'Menu items already exist' });
    }
  } catch (error) {
    console.error('Error seeding menu items:', error);
    res.status(500).json({ error: 'Failed to seed menu items' });
  }
});

export default router;