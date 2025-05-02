require('dotenv').config();
const { db } = require('../db');
const { menuItems } = require('../shared/schema');
const { eq, and } = require('drizzle-orm');

async function addCmsMenuItem() {
  try {
    console.log('Adding CMS Pages menu item...');
    
    // First check if CMS Pages item already exists
    const existingItem = await db.query.menuItems.findFirst({
      where: and(
        eq(menuItems.label, 'CMS Pages'),
        eq(menuItems.menuType, 'admin')
      )
    });
    
    if (existingItem) {
      console.log('CMS Pages menu item already exists');
      return;
    }
    
    // Find the Content Management parent menu
    const contentManagement = await db.query.menuItems.findFirst({
      where: and(
        eq(menuItems.label, 'Content Management'),
        eq(menuItems.menuType, 'admin')
      )
    });
    
    // Insert the CMS Pages menu item
    await db.insert(menuItems).values({
      label: 'CMS Pages',
      url: '/admin/pages',
      icon: 'FileText',
      menuType: 'admin',
      permissionLevel: 'admin',
      order: 2200,
      active: true,
      parentId: contentManagement ? contentManagement.id : null
    });
    
    console.log('CMS Pages menu item added successfully');
  } catch (error) {
    console.error('Error adding CMS Pages menu item:', error);
  } finally {
    process.exit(0);
  }
}

addCmsMenuItem();