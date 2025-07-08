/**
 * Initial Badges Setup
 * 
 * This module contains functions to set up initial badges for the Creek
 * Reporting Gamification feature.
 */

import { db } from '../db';
import { creekReportBadges } from '../../db/creek-reports-schema';
import { eq } from 'drizzle-orm';

// Default badges configuration
const defaultBadges = [
  // Total reports badges
  {
    name: 'Creek Reporter',
    description: 'Submit your first creek report',
    imageUrl: '/assets/badges/creek-reporter.svg',
    requiredReports: 1,
    reportType: 'total',
    bassCoinsReward: 5
  },
  {
    name: 'Creek Scout',
    description: 'Submit 5 creek reports',
    imageUrl: '/assets/badges/creek-scout.svg',
    requiredReports: 5,
    reportType: 'total',
    bassCoinsReward: 10
  },
  {
    name: 'Creek Ranger',
    description: 'Submit 15 creek reports',
    imageUrl: '/assets/badges/creek-ranger.svg',
    requiredReports: 15,
    reportType: 'total',
    bassCoinsReward: 20
  },
  {
    name: 'Creek Guardian',
    description: 'Submit 30 creek reports',
    imageUrl: '/assets/badges/creek-guardian.svg',
    requiredReports: 30,
    reportType: 'total',
    bassCoinsReward: 30
  },
  {
    name: 'Creek Wizard',
    description: 'Submit 50 creek reports',
    imageUrl: '/assets/badges/creek-wizard.svg',
    requiredReports: 50,
    reportType: 'total',
    bassCoinsReward: 50
  },
  
  // Verified report badges
  {
    name: 'Accurate Reporter',
    description: 'Get your first report verified for accuracy',
    imageUrl: '/assets/badges/accurate-reporter.svg',
    requiredReports: 1,
    reportType: 'verified',
    bassCoinsReward: 5
  },
  {
    name: 'Truth Seeker',
    description: 'Get 10 reports verified for accuracy',
    imageUrl: '/assets/badges/truth-seeker.svg',
    requiredReports: 10,
    reportType: 'verified',
    bassCoinsReward: 15
  },
  {
    name: 'Trusted Source',
    description: 'Get 25 reports verified for accuracy',
    imageUrl: '/assets/badges/trusted-source.svg',
    requiredReports: 25,
    reportType: 'verified',
    bassCoinsReward: 25
  },
  
  // Helpful report badges
  {
    name: 'Helpful Hand',
    description: 'Get your first report marked as helpful by others',
    imageUrl: '/assets/badges/helpful-hand.svg',
    requiredReports: 1,
    reportType: 'helpful',
    bassCoinsReward: 5
  },
  {
    name: 'Community Guide',
    description: 'Get 5 reports marked as helpful by others',
    imageUrl: '/assets/badges/community-guide.svg',
    requiredReports: 5,
    reportType: 'helpful',
    bassCoinsReward: 15
  },
  {
    name: 'Creek Legend',
    description: 'Get 15 reports marked as helpful by others',
    imageUrl: '/assets/badges/creek-legend.svg',
    requiredReports: 15,
    reportType: 'helpful',
    bassCoinsReward: 30
  }
];

/**
 * Initialize default badges in the database
 * This function checks if badges already exist and only adds missing ones
 */
export async function initializeDefaultBadges() {
  try {
    console.log('Initializing default creek report badges...');
    
    // Get existing badges
    const existingBadges = await db.select({
      name: creekReportBadges.name
    }).from(creekReportBadges);
    
    const existingBadgeNames = existingBadges.map(badge => badge.name);
    
    // Filter out badges that already exist
    const badgesToCreate = defaultBadges.filter(
      badge => !existingBadgeNames.includes(badge.name)
    );
    
    if (badgesToCreate.length === 0) {
      console.log('All default badges already exist. No new badges created.');
      return;
    }
    
    // Insert missing badges
    await db.insert(creekReportBadges).values(badgesToCreate);
    
    console.log(`Created ${badgesToCreate.length} new default badges.`);
  } catch (error) {
    console.error('Error initializing default badges:', error);
  }
}

/**
 * Update an existing badge or create if it doesn't exist
 */
export async function updateOrCreateBadge(badge: {
  name: string;
  description?: string;
  imageUrl?: string;
  requiredReports?: number;
  reportType?: string;
  bassCoinsReward?: number;
}) {
  try {
    // Check if badge exists
    const existingBadge = await db.select()
      .from(creekReportBadges)
      .where(eq(creekReportBadges.name, badge.name))
      .limit(1);
    
    if (existingBadge.length > 0) {
      // Update existing badge
      await db.update(creekReportBadges)
        .set(badge)
        .where(eq(creekReportBadges.name, badge.name));
      
      console.log(`Updated badge: ${badge.name}`);
    } else {
      // Create new badge
      await db.insert(creekReportBadges).values(badge);
      
      console.log(`Created new badge: ${badge.name}`);
    }
  } catch (error) {
    console.error(`Error updating/creating badge ${badge.name}:`, error);
  }
}