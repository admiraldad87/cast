import { db } from "../db";
import { permissions } from "../db/schema";
import { eq } from "drizzle-orm";

interface CreatePermissionParams {
  name: string;
  description?: string;
  type: 'page' | 'feature' | 'resource';
  resourceId?: number;
  resourceType?: string;
  adminAccess?: boolean;
  creatorAccess?: boolean;
  userAccess?: boolean;
  guestAccess?: boolean;
  // Bass Coins fields
  bassCoinsEnabled?: boolean;
  defaultReward?: number;
  minReward?: number;
  maxReward?: number;
  cooldownMinutes?: number;
  dailyLimit?: number;
  weeklyLimit?: number;
  monthlyLimit?: number;
}

async function createPermission({
  name,
  description,
  type,
  resourceId,
  resourceType,
  adminAccess = true,
  creatorAccess = false,
  userAccess = false,
  guestAccess = false,
  // Bass Coins defaults
  bassCoinsEnabled = false,
  defaultReward = 1.00,
  minReward = 0.00,
  maxReward = 10.00,
  cooldownMinutes = 0,
  dailyLimit = 0,
  weeklyLimit = 0,
  monthlyLimit = 0,
}: CreatePermissionParams) {
  try {
    // Check if permission already exists
    const existingPerm = await db.query.permissions.findFirst({
      where: eq(permissions.name, name),
    });

    if (existingPerm) {
      console.log(`Permission '${name}' already exists`);
      return existingPerm;
    }

    // Create new permission with Bass Coins configuration
    const [newPermission] = await db.insert(permissions).values({
      name,
      description,
      type,
      resourceId,
      resourceType,
      adminAccess,
      creatorAccess,
      userAccess,
      guestAccess,
      // Add Bass Coins configuration
      bassCoinsEnabled,
      defaultReward: type === 'feature' ? defaultReward : null,
      minReward: type === 'feature' ? minReward : null,
      maxReward: type === 'feature' ? maxReward : null,
      cooldownMinutes: type === 'feature' ? cooldownMinutes : null,
      dailyLimit: type === 'feature' ? dailyLimit : null,
      weeklyLimit: type === 'feature' ? weeklyLimit : null,
      monthlyLimit: type === 'feature' ? monthlyLimit : null,
    }).returning();

    console.log(`Created permission: ${name}`);
    return newPermission;
  } catch (error) {
    console.error(`Error creating permission:`, error);
    throw error;
  }
}

export { createPermission };