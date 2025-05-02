import { Router, Request, Response } from 'express';
import { db } from '../db';
import { menuItems } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { checkPermission } from '../middleware/check-permission';

const router = Router();

// POST /api/admin/add-cms-menu
// Add CMS Pages menu item to the admin menu
router.post('/', checkPermission('feature', 'manage-cms'), async (req: Request, res: Response) => {
  try {
    // Check if CMS Pages menu item already exists
    const existingItem = await db.query.menuItems.findFirst({
      where: and(
        eq(menuItems.label, 'CMS Pages'),
        eq(menuItems.menuType, 'admin')
      )
    });
    
    if (existingItem) {
      return res.json({ message: 'CMS Pages menu item already exists', item: existingItem });
    }
    
    // Find the Content Management parent menu
    const contentManagement = await db.query.menuItems.findFirst({
      where: and(
        eq(menuItems.label, 'Content Management'),
        eq(menuItems.menuType, 'admin')
      )
    });
    
    // Insert the CMS Pages menu item
    const [newMenuItem] = await db.insert(menuItems)
      .values({
        label: 'CMS Pages',
        url: '/admin/pages',
        icon: 'FileText',
        menuType: 'admin',
        permissionLevel: 'admin',
        order: 2200,
        active: true,
        parentId: contentManagement ? contentManagement.id : null
      })
      .returning();
    
    return res.status(201).json({ 
      message: 'CMS Pages menu item added successfully', 
      item: newMenuItem 
    });
  } catch (error) {
    console.error('Error adding CMS Pages menu item:', error);
    return res.status(500).json({ error: 'Failed to add CMS Pages menu item' });
  }
});

export default router;