import express from 'express';
import { routeSeoSettings, insertRouteSeoSettingsSchema, selectRouteSeoSettingsSchema } from '../../db/schema';
import { db } from '../db';
import { eq, ne, and } from 'drizzle-orm';
import { z } from 'zod';

const router = express.Router();

// Get all SEO settings
router.get('/', async (req, res) => {
  try {
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;
    
    // Non-admins can only see active settings
    const query = isAdmin 
      ? db.select().from(routeSeoSettings)
      : db.select().from(routeSeoSettings).where(eq(routeSeoSettings.isActive, true));
    
    const settings = await query;
    res.json(settings);
  } catch (error) {
    console.error('Error fetching SEO settings:', error);
    res.status(500).json({ error: 'Failed to fetch SEO settings' });
  }
});

// Get SEO settings for a specific route
router.get('/by-route', async (req, res) => {
  try {
    const route = req.query.route as string;
    
    if (!route) {
      return res.status(400).json({ error: 'Route parameter is required' });
    }
    
    // Normalize the route (remove trailing slash except for root)
    const normalizedRoute = route === '/' ? '/' : route.replace(/\/$/, '');
    
    // Get all active SEO settings
    const allSettings = await db
      .select()
      .from(routeSeoSettings)
      .where(eq(routeSeoSettings.isActive, true));
      
    // Find matching route pattern
    const settings = allSettings.find(setting => {
      // Exact match
      if (setting.route === normalizedRoute) return true;
      
      // Variable pattern match
      const pattern = setting.route.replace(/{[^}]+}/g, '([^/]+)');
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(normalizedRoute);
    });

    // If found, process any variables
    let processedSettings = settings;
    if (settings && route.includes('/')) {
      const segments = route.split('/');
      const patternSegments = settings.route.split('/');
      
      let variables: Record<string, string> = {};
      
      // Extract variable values
      patternSegments.forEach((pattern, i) => {
        if (pattern.startsWith('{') && pattern.endsWith('}')) {
          const varName = pattern.slice(1, -1).toLowerCase();
          variables[varName] = segments[i] || '';
        }
      });

      // Replace variables in title and description
      processedSettings = {
        ...settings,
        title: settings.title.replace(/{([^}]+)}/g, (_, key) => variables[key.toLowerCase()] || ''),
        metaDescription: settings.metaDescription?.replace(/{([^}]+)}/g, (_, key) => variables[key.toLowerCase()] || '')
      };
    }
    
    if (!processedSettings) {
      return res.status(404).json({ error: 'SEO settings not found for this route' });
    }
    
    res.json(processedSettings);
  } catch (error) {
    console.error('Error fetching SEO settings by route:', error);
    res.status(500).json({ error: 'Failed to fetch SEO settings' });
  }
});

// Get SEO settings by ID
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    
    const [settings] = await db
      .select()
      .from(routeSeoSettings)
      .where(eq(routeSeoSettings.id, id));
    
    if (!settings) {
      return res.status(404).json({ error: 'SEO settings not found' });
    }
    
    res.json(settings);
  } catch (error) {
    console.error('Error fetching SEO settings by ID:', error);
    res.status(500).json({ error: 'Failed to fetch SEO settings' });
  }
});

// Create new SEO settings
router.post('/', async (req, res) => {
  try {
    // Verify admin permissions
    if (!req.user || !(req.user?.role === 'admin' || req.user?.isAdmin)) {
      return res.status(403).json({ error: 'Admin permission required' });
    }
    
    // Validate the request body
    const parsedBody = insertRouteSeoSettingsSchema.safeParse(req.body);
    
    if (!parsedBody.success) {
      return res.status(400).json({ 
        error: 'Invalid request data', 
        details: parsedBody.error.format() 
      });
    }
    
    // Normalize the route (remove trailing slash except for root)
    const route = parsedBody.data.route === '/' 
      ? '/' 
      : parsedBody.data.route.replace(/\/$/, '');
    
    // Check if route already exists
    const [existingSetting] = await db
      .select()
      .from(routeSeoSettings)
      .where(eq(routeSeoSettings.route, route));
    
    if (existingSetting) {
      return res.status(409).json({ 
        error: 'SEO settings for this route already exist', 
        existingId: existingSetting.id 
      });
    }
    
    // Create the new settings object
    const newSettingsData = {
      ...parsedBody.data,
      route,
      createdBy: req.user.id,
      updatedBy: req.user.id
    };
    
    // Insert the new settings
    const [newSettings] = await db.insert(routeSeoSettings).values(newSettingsData).returning();
    
    res.status(201).json(newSettings);
  } catch (error) {
    console.error('Error creating SEO settings:', error);
    res.status(500).json({ error: 'Failed to create SEO settings' });
  }
});

// Update SEO settings
router.put('/:id', async (req, res) => {
  try {
    // Verify admin permissions
    if (!req.user || !(req.user?.role === 'admin' || req.user?.isAdmin)) {
      return res.status(403).json({ error: 'Admin permission required' });
    }
    
    const id = Number(req.params.id);
    
    // Validate the request body
    const parsedBody = insertRouteSeoSettingsSchema.safeParse(req.body);
    
    if (!parsedBody.success) {
      return res.status(400).json({ 
        error: 'Invalid request data', 
        details: parsedBody.error.format() 
      });
    }
    
    // Normalize the route (remove trailing slash except for root)
    const route = parsedBody.data.route === '/' 
      ? '/' 
      : parsedBody.data.route.replace(/\/$/, '');
    
    // Check if route already exists on a different ID
    const [existingSetting] = await db
      .select()
      .from(routeSeoSettings)
      .where(and(
        eq(routeSeoSettings.route, route),
        ne(routeSeoSettings.id, id)
      ));
    
    if (existingSetting) {
      return res.status(409).json({ 
        error: 'Another page is already using this route', 
        existingId: existingSetting.id 
      });
    }
    
    // First get the existing record
    const [existingRecord] = await db
      .select()
      .from(routeSeoSettings)
      .where(eq(routeSeoSettings.id, id));
      
    if (!existingRecord) {
      return res.status(404).json({ error: 'SEO settings not found' });
    }
    
    // Extract only the fields we want to update to avoid type issues
    const updateFields = {
      title: parsedBody.data.title,
      route: route,
      metaDescription: parsedBody.data.metaDescription,
      metaKeywords: parsedBody.data.metaKeywords,
      ogTitle: parsedBody.data.ogTitle,
      ogDescription: parsedBody.data.ogDescription,
      ogImage: parsedBody.data.ogImage,
      twitterTitle: parsedBody.data.twitterTitle,
      twitterDescription: parsedBody.data.twitterDescription,
      twitterImage: parsedBody.data.twitterImage, 
      canonicalUrl: parsedBody.data.canonicalUrl,
      structuredData: parsedBody.data.structuredData,
      isActive: parsedBody.data.isActive,
      updatedBy: req.user.id,
      updatedAt: new Date()
    };
    
    // Log what we're updating with
    console.log('Updating SEO settings with data:', updateFields);
    
    // Update the settings
    const [updatedSettings] = await db
      .update(routeSeoSettings)
      .set(updateFields)
      .where(eq(routeSeoSettings.id, id))
      .returning();
    
    if (!updatedSettings) {
      return res.status(404).json({ error: 'SEO settings not found' });
    }
    
    res.json(updatedSettings);
  } catch (error) {
    console.error('Error updating SEO settings:', error);
    res.status(500).json({ error: 'Failed to update SEO settings' });
  }
});

// Delete SEO settings
router.delete('/:id', async (req, res) => {
  try {
    // Verify admin permissions
    if (!req.user || !(req.user?.role === 'admin' || req.user?.isAdmin)) {
      return res.status(403).json({ error: 'Admin permission required' });
    }
    
    const id = Number(req.params.id);
    
    // Delete the settings
    const [deletedSettings] = await db
      .delete(routeSeoSettings)
      .where(eq(routeSeoSettings.id, id))
      .returning();
    
    if (!deletedSettings) {
      return res.status(404).json({ error: 'SEO settings not found' });
    }
    
    res.json({ message: 'SEO settings deleted successfully', id });
  } catch (error) {
    console.error('Error deleting SEO settings:', error);
    res.status(500).json({ error: 'Failed to delete SEO settings' });
  }
});

export default router;