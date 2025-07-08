/**
 * Creek Notification Helper
 * 
 * Helper utility to determine when creek data changes are significant enough to notify users
 * and to generate appropriate notification content
 */

import { logger } from './logger';
import { NotificationService } from '../services/notification-service';
import { db } from '../db';
import { creekFavorites, users } from '@shared/schema';
import { eq, and } from 'drizzle-orm';

// Threshold constants for determining significant changes
const FLOW_RATE_PERCENT_THRESHOLD = 15; // 15% change in flow rate is significant
const FLOW_RATE_ABSOLUTE_THRESHOLD = 50; // 50 cfs absolute change is significant
const DEPTH_PERCENT_THRESHOLD = 10;  // 10% change in depth is significant  
const DEPTH_ABSOLUTE_THRESHOLD = 0.5; // 0.5 feet absolute change is significant
const TEMPERATURE_THRESHOLD = 5;    // 5 degrees change is significant

// Type definition for creek metadata
interface CreekMetadata {
  id: string;
  name: string;
  county: string;
  state: string;
  latitude: number;
  longitude: number;
  flow?: number;
  depth?: number;
  temperature?: number;
  stage?: number;
  status?: string;
  lastUpdated?: string;
  dataSource?: string;
}

export class CreekNotificationHelper {
  /**
   * Check if a creek's metadata has changed significantly compared to previous data
   */
  static hasSignificantChanges(oldData: CreekMetadata, newData: CreekMetadata): boolean {
    // Check for significant flow rate change
    if (oldData.flow !== undefined && newData.flow !== undefined) {
      const percentChange = oldData.flow > 0 
        ? Math.abs((newData.flow - oldData.flow) / oldData.flow * 100) 
        : 0;
      const absoluteChange = Math.abs(newData.flow - oldData.flow);
      
      if (percentChange >= FLOW_RATE_PERCENT_THRESHOLD || absoluteChange >= FLOW_RATE_ABSOLUTE_THRESHOLD) {
        logger.info(`Significant flow change detected for creek ${newData.id}: ${oldData.flow} -> ${newData.flow} (${percentChange.toFixed(1)}%)`);
        return true;
      }
    }
    
    // Check for significant depth change
    if (oldData.depth !== undefined && newData.depth !== undefined) {
      const percentChange = oldData.depth > 0 
        ? Math.abs((newData.depth - oldData.depth) / oldData.depth * 100) 
        : 0;
      const absoluteChange = Math.abs(newData.depth - oldData.depth);
      
      if (percentChange >= DEPTH_PERCENT_THRESHOLD || absoluteChange >= DEPTH_ABSOLUTE_THRESHOLD) {
        logger.info(`Significant depth change detected for creek ${newData.id}: ${oldData.depth} -> ${newData.depth} (${percentChange.toFixed(1)}%)`);
        return true;
      }
    }
    
    // Check for significant temperature change
    if (oldData.temperature !== undefined && newData.temperature !== undefined) {
      const tempChange = Math.abs(newData.temperature - oldData.temperature);
      
      if (tempChange >= TEMPERATURE_THRESHOLD) {
        logger.info(`Significant temperature change detected for creek ${newData.id}: ${oldData.temperature} -> ${newData.temperature}`);
        return true;
      }
    }
    
    // Check for status change (e.g., from normal to flooded)
    if (oldData.status !== newData.status) {
      logger.info(`Status change detected for creek ${newData.id}: ${oldData.status} -> ${newData.status}`);
      return true;
    }
    
    return false;
  }
  
  /**
   * Determine the type of change between old and new creek data
   */
  static getChangeType(oldData: CreekMetadata, newData: CreekMetadata): string {
    if (oldData.flow !== undefined && newData.flow !== undefined && 
        Math.abs((newData.flow - oldData.flow) / oldData.flow * 100) >= FLOW_RATE_PERCENT_THRESHOLD) {
      return 'flow';
    }
    
    if (oldData.depth !== undefined && newData.depth !== undefined && 
        Math.abs((newData.depth - oldData.depth) / oldData.depth * 100) >= DEPTH_PERCENT_THRESHOLD) {
      return 'depth';
    }
    
    if (oldData.temperature !== undefined && newData.temperature !== undefined && 
        Math.abs(newData.temperature - oldData.temperature) >= TEMPERATURE_THRESHOLD) {
      return 'temperature';
    }
    
    if (oldData.status !== newData.status) {
      return 'status';
    }
    
    return 'general';
  }
  
  /**
   * Generate notification data based on creek changes
   */
  static generateNotificationData(oldData: CreekMetadata, newData: CreekMetadata) {
    const changeType = this.getChangeType(oldData, newData);
    let title = '';
    let message = '';
    
    switch (changeType) {
      case 'flow':
        const flowChange = newData.flow! > oldData.flow! ? 'increased' : 'decreased';
        const flowPercent = Math.abs((newData.flow! - oldData.flow!) / oldData.flow! * 100).toFixed(1);
        
        title = `Flow Update: ${newData.name}`;
        message = `Flow rate has ${flowChange} by ${flowPercent}% to ${newData.flow} cfs.`;
        break;
        
      case 'depth':
        const depthChange = newData.depth! > oldData.depth! ? 'risen' : 'fallen';
        const depthDiff = Math.abs(newData.depth! - oldData.depth!).toFixed(2);
        
        title = `Water Level Update: ${newData.name}`;
        message = `Water level has ${depthChange} by ${depthDiff} ft to ${newData.depth} ft.`;
        break;
        
      case 'temperature':
        const tempChange = newData.temperature! > oldData.temperature! ? 'increased' : 'decreased';
        const tempDiff = Math.abs(newData.temperature! - oldData.temperature!).toFixed(1);
        
        title = `Temperature Update: ${newData.name}`;
        message = `Water temperature has ${tempChange} by ${tempDiff}°F to ${newData.temperature}°F.`;
        break;
        
      case 'status':
        title = `Status Change: ${newData.name}`;
        message = `Status has changed from ${oldData.status || 'unknown'} to ${newData.status}.`;
        break;
        
      default:
        title = `Update: ${newData.name}`;
        message = `New data is available for ${newData.name}.`;
    }
    
    return {
      title,
      message,
      type: 'creek_update' as const,
      creekId: parseInt(newData.id),
      creekName: newData.name,
      flowRate: newData.flow,
      oldFlowRate: oldData.flow,
      depth: newData.depth,
      oldDepth: oldData.depth,
      temperature: newData.temperature,
      oldTemperature: oldData.temperature,
      status: newData.status,
      oldStatus: oldData.status,
      iconUrl: this.getIconForChangeType(changeType),
      url: `/creeks/${newData.id}`
    };
  }
  
  /**
   * Get appropriate icon for notification based on change type
   */
  private static getIconForChangeType(changeType: string): string {
    switch (changeType) {
      case 'flow':
        return '/icons/flow-icon.svg';
      case 'depth':
        return '/icons/depth-icon.svg';
      case 'temperature':
        return '/icons/temperature-icon.svg';
      case 'status':
        return '/icons/status-icon.svg';
      default:
        return '/icons/creek-icon.svg';
    }
  }
  
  /**
   * Process creek metadata changes and send notifications to users if needed
   */
  static async processCreekChanges(creekId: number, oldData: CreekMetadata, newData: CreekMetadata): Promise<boolean> {
    try {
      // Check if changes are significant enough for notification
      if (!this.hasSignificantChanges(oldData, newData)) {
        logger.debug(`No significant changes for creek ${creekId}, skipping notifications`);
        return false;
      }
      
      // Find users who have this creek as a favorite
      const favorites = await db
        .select({ userId: creekFavorites.userId })
        .from(creekFavorites)
        .where(eq(creekFavorites.creekId, creekId));
      
      if (favorites.length === 0) {
        logger.debug(`No users have favorited creek ${creekId}, skipping notifications`);
        return false;
      }
      
      // Generate notification data
      const notificationData = this.generateNotificationData(oldData, newData);
      
      // Send notification to each user who has favorited this creek
      for (const favorite of favorites) {
        await NotificationService.sendNotification(favorite.userId, notificationData);
      }
      
      logger.info(`Sent creek update notifications to ${favorites.length} users for creek ${creekId}`);
      return true;
    } catch (error) {
      logger.error(`Error processing creek changes for creek ${creekId}:`, error);
      return false;
    }
  }
}