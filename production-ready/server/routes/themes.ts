import { Router } from 'express';
import { db } from '../db';
import { themes } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  if (!req.user.isAdmin) {
    return res.status(403).json({ error: 'Admin permission required' });
  }
  
  next();
};

const router = Router();

// Get all themes
router.get('/', async (req, res) => {
  try {
    const allThemes = await db.select().from(themes).where(
      req.query.includeInactive === 'true' 
        ? undefined 
        : eq(themes.isActive, true)
    );
    res.json(allThemes);
  } catch (error) {
    console.error('Error fetching themes:', error);
    res.status(500).json({ error: 'Failed to fetch themes' });
  }
});

// Get default theme - MUST come before /:id route to avoid parameter confusion
router.get('/default', async (req, res) => {
  try {
    console.log('Getting default theme...');
    
    // Use raw SQL query for safer extraction of default theme
    const result = await db.execute(`
      SELECT * FROM themes 
      WHERE is_default = true 
      LIMIT 1
    `);
    
    console.log('Default theme query result:', result);
    
    if (!result || !result.rows || result.rows.length === 0) {
      console.log('No default theme found');
      return res.status(404).json({ error: 'No default theme found' });
    }
    
    const defaultTheme = result.rows[0];
    console.log('Default theme found:', defaultTheme.name, 'ID:', defaultTheme.id);
    
    res.json(defaultTheme);
  } catch (error) {
    console.error('Error fetching default theme:', error);
    res.status(500).json({ error: 'Failed to fetch default theme' });
  }
});

// Get a specific theme by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if id is a valid number to avoid NaN errors
    const themeId = Number(id);
    if (isNaN(themeId)) {
      console.error(`Invalid theme ID format: ${id}`);
      return res.status(400).json({ error: 'Invalid theme ID format' });
    }
    
    const [theme] = await db.select().from(themes).where(eq(themes.id, themeId));
    
    if (!theme) {
      return res.status(404).json({ error: 'Theme not found' });
    }
    
    res.json(theme);
  } catch (error) {
    console.error('Error fetching theme:', error);
    res.status(500).json({ error: 'Failed to fetch theme' });
  }
});

// Create a new theme (admin only)
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { 
      name, 
      displayName, 
      colorScheme, 
      colors, 
      headerColors, 
      sidebarColors,
      navMenuColors,
      creekContainerColors,
      iconColors,
      buttonColors,
      cardColors,
      avatarColors,
      backgroundElementColors,
      cssDesktop, 
      cssTablet, 
      cssMobile, 
      isDefault, 
      isActive 
    } = req.body;
    
    // Basic validation
    if (!name || !displayName || !colors) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // If this theme is set as default, unset any existing default themes
    if (isDefault) {
      await db.update(themes)
        .set({ isDefault: false })
        .where(eq(themes.isDefault, true));
    }
    
    // Insert the new theme
    const [newTheme] = await db.insert(themes)
      .values({
        name,
        displayName,
        colorScheme: colorScheme || 'light',
        colors,
        headerColors,
        sidebarColors,
        navMenuColors,
        creekContainerColors,
        iconColors,
        buttonColors,
        cardColors,
        avatarColors,
        backgroundElementColors,
        cssDesktop,
        cssTablet,
        cssMobile,
        isDefault: !!isDefault,
        isActive: isActive !== false, // Default to active if not specified
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: req.user?.id,
        updatedBy: req.user?.id
      })
      .returning();
    
    res.status(201).json(newTheme);
  } catch (error) {
    console.error('Error creating theme:', error);
    res.status(500).json({ error: 'Failed to create theme' });
  }
});

// Update a theme (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      name, 
      displayName, 
      colorScheme, 
      colors, 
      headerColors, 
      sidebarColors,
      navMenuColors,
      creekContainerColors,
      iconColors,
      buttonColors,
      cardColors,
      avatarColors,
      backgroundElementColors,
      cssDesktop, 
      cssTablet, 
      cssMobile, 
      isDefault, 
      isActive 
    } = req.body;
    
    // Log the request body for debugging
    console.log('Theme update request body:', JSON.stringify(req.body));
    
    // Basic validation
    if (!name || !displayName || !colors) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // If this theme is set as default, unset any existing default themes
    if (isDefault) {
      await db.update(themes)
        .set({ isDefault: false })
        .where(eq(themes.isDefault, true));
    }
    
    // Update the theme
    const [updatedTheme] = await db.update(themes)
      .set({
        name,
        displayName,
        colorScheme: colorScheme || 'light',
        colors,
        headerColors,
        sidebarColors,
        navMenuColors,
        creekContainerColors,
        iconColors,
        buttonColors,
        cardColors,
        avatarColors,
        backgroundElementColors,
        cssDesktop,
        cssTablet,
        cssMobile,
        isDefault: !!isDefault,
        isActive: isActive !== false,
        updatedAt: new Date(),
        updatedBy: req.user?.id
      })
      .where(eq(themes.id, parseInt(id)))
      .returning();
    
    if (!updatedTheme) {
      return res.status(404).json({ error: 'Theme not found' });
    }
    
    res.json(updatedTheme);
  } catch (error) {
    console.error('Error updating theme:', error);
    res.status(500).json({ error: 'Failed to update theme' });
  }
});

// Delete a theme (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if theme exists and is not the default theme
    const [themeToDelete] = await db.select().from(themes).where(eq(themes.id, parseInt(id)));
    
    if (!themeToDelete) {
      return res.status(404).json({ error: 'Theme not found' });
    }
    
    if (themeToDelete.isDefault) {
      return res.status(400).json({ error: 'Cannot delete the default theme' });
    }
    
    // Delete the theme
    await db.delete(themes).where(eq(themes.id, parseInt(id)));
    
    res.json({ success: true, message: 'Theme deleted successfully' });
  } catch (error) {
    console.error('Error deleting theme:', error);
    res.status(500).json({ error: 'Failed to delete theme' });
  }
});

// Reset all users to default theme (admin only)
router.post('/reset-all-users', requireAdmin, async (req, res) => {
  try {
    console.log('Reset all users to default theme request received');
    
    // Find default theme
    const [defaultTheme] = await db.select().from(themes).where(eq(themes.isDefault, true));
    
    if (!defaultTheme) {
      console.log('No default theme found');
      return res.status(404).json({ error: 'No default theme found' });
    }
    
    console.log('Default theme found:', defaultTheme.name, 'ID:', defaultTheme.id);
    
    // Using raw SQL query for simplicity
    try {
      console.log('Attempting to update users table with theme ID:', defaultTheme.id);
      
      // Execute raw SQL to update all users - this is more direct
      // Note: The users table does not have an updated_at column
      const result = await db.execute(`
        UPDATE users 
        SET theme_id = ${defaultTheme.id}
      `);
      
      console.log('Update successful via raw SQL');
      
      res.json({ 
        success: true, 
        message: `All users have been reset to the default theme: ${defaultTheme.displayName}`,
        defaultThemeId: defaultTheme.id,
        defaultThemeName: defaultTheme.name
      });
    } catch (updateError) {
      console.error('Error in update operation:', updateError);
      throw updateError;
    }
  } catch (error) {
    console.error('Error resetting user themes:', error);
    
    // More detailed error response
    let errorMessage = 'Failed to reset user themes';
    if (error instanceof Error) {
      errorMessage = `${errorMessage}: ${error.message}`;
    }
    
    res.status(500).json({ error: errorMessage });
  }
});

// This route was moved up before the /:id route to prevent conflicts

export default router;