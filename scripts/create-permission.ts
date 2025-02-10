import { db } from "../db";
import { permissions, bassCoinsFeatureRewards, bassCoinsSettings } from "../db/schema";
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

    // Create new permission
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
    }).returning();

    console.log(`Created permission: ${name}`);

    // If it's a feature permission, create corresponding Bass Coins reward
    if (type === 'feature') {
      try {
        // Get default reward amount from settings
        const settings = await db.query.bassCoinsSettings.findFirst();
        const defaultReward = settings?.defaultFeatureReward ?? "1.00";

        // Create Bass Coins feature reward
        await db.insert(bassCoinsFeatureRewards).values({
          featureId: newPermission.id,
          rewardAmount: defaultReward,
          isActive: true,
          cooldownMinutes: 0,
        });

        console.log(`Created Bass Coins reward for feature: ${name}`);
      } catch (error) {
        console.error(`Error creating Bass Coins reward:`, error);
        // Don't throw here - we want to keep the permission even if reward creation fails
      }
    }

    return newPermission;
  } catch (error) {
    console.error(`Error creating permission:`, error);
    throw error;
  }
}

// Example usage in command line
const args = process.argv.slice(2);
if (args.length > 0) {
  const [name, type = 'page', description = ''] = args;
  createPermission({ name, type: type as 'page' | 'feature' | 'resource', description })
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

export { createPermission };