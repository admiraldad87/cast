
import { db } from "../db";
import { permissions } from "../db/schema";
import { eq } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import * as readline from 'readline';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define the permission types
const PERMISSION_TYPES = ['page', 'feature', 'resource'] as const;

interface CreatePermissionParams {
  name: string;
  description?: string;
  type: typeof PERMISSION_TYPES[number];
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

// Create readline interface with proper error handling
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

// Promisify readline question
function question(query: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(query + ' ');
    rl.question('', resolve);
  });
}

async function addPermissionToUI(permission: CreatePermissionParams) {
  const uiFilePath = path.join(__dirname, '../client/src/pages/admin/permissions.tsx');
  try {
    let content = await fs.readFile(uiFilePath, 'utf8');

    // Add to the appropriate section based on permission type
    const insertPoint = content.indexOf(`{form.watch('type') === '${permission.type}' && [`);
    if (insertPoint !== -1) {
      const newSelectItem = `                      <SelectItem key="${permission.name}" value="${permission.name}">${permission.description || permission.name}</SelectItem>,\n`;
      content = content.slice(0, insertPoint + `{form.watch('type') === '${permission.type}' && [`.length + 1) +
               newSelectItem +
               content.slice(insertPoint + `{form.watch('type') === '${permission.type}' && [`.length + 1);

      await fs.writeFile(uiFilePath, content);
      console.log('Successfully updated UI component');
    } else {
      console.error('Could not find insertion point in UI file');
      throw new Error('Failed to locate insertion point in UI file');
    }
  } catch (error) {
    console.error('Error updating UI component:', error);
    throw error;
  }
}

async function createPermissionInteractive() {
  try {
    console.log('\n=== Interactive Permission Creation Tool ===\n');

    // Get basic permission info
    const name = await question('Enter permission name (e.g., view_profile):');
    if (!name) throw new Error('Permission name is required');

    const description = await question('Enter permission description (optional):');

    console.log('\nAvailable permission types:');
    PERMISSION_TYPES.forEach((type, index) => {
      console.log(`${index + 1}. ${type}`);
    });

    const typeInput = await question('Select permission type (enter number):');
    const typeIndex = parseInt(typeInput) - 1;

    if (typeIndex < 0 || typeIndex >= PERMISSION_TYPES.length) {
      throw new Error('Invalid permission type selected');
    }

    const type = PERMISSION_TYPES[typeIndex];

    // Get access levels
    const adminAccess = (await question('Allow admin access? (y/N):')).toLowerCase().startsWith('y');
    const creatorAccess = (await question('Allow creator access? (y/N):')).toLowerCase().startsWith('y');
    const userAccess = (await question('Allow user access? (y/N):')).toLowerCase().startsWith('y');
    const guestAccess = (await question('Allow guest access? (y/N):')).toLowerCase().startsWith('y');

    // Bass Coins configuration for features
    let bassCoinsConfig = {};
    if (type === 'feature') {
      const enableBassCoins = (await question('Enable Bass Coins rewards? (y/N):')).toLowerCase().startsWith('y');
      if (enableBassCoins) {
        const defaultReward = parseFloat(await question('Enter default reward amount:'));
        if (isNaN(defaultReward)) throw new Error('Invalid default reward amount');

        const minReward = parseFloat(await question('Enter minimum reward amount:'));
        if (isNaN(minReward)) throw new Error('Invalid minimum reward amount');

        const maxReward = parseFloat(await question('Enter maximum reward amount:'));
        if (isNaN(maxReward)) throw new Error('Invalid maximum reward amount');

        const cooldownMinutes = parseInt(await question('Enter cooldown in minutes:'));
        if (isNaN(cooldownMinutes)) throw new Error('Invalid cooldown minutes');

        bassCoinsConfig = {
          bassCoinsEnabled: true,
          defaultReward,
          minReward,
          maxReward,
          cooldownMinutes,
          dailyLimit: parseInt(await question('Enter daily limit:')),
          weeklyLimit: parseInt(await question('Enter weekly limit:')),
          monthlyLimit: parseInt(await question('Enter monthly limit:')),
        };
      }
    }

    // Resource-specific configuration
    let resourceConfig = {};
    if (type === 'resource') {
      const resourceId = parseInt(await question('Enter resource ID (optional, press enter to skip):'));
      const resourceType = await question('Enter resource type (optional, press enter to skip):');
      if (!isNaN(resourceId) || resourceType) {
        resourceConfig = {
          resourceId: isNaN(resourceId) ? undefined : resourceId,
          resourceType: resourceType || undefined,
        };
      }
    }

    // Create the permission
    const permissionParams: CreatePermissionParams = {
      name,
      description: description || undefined,
      type,
      adminAccess,
      creatorAccess,
      userAccess,
      guestAccess,
      ...bassCoinsConfig,
      ...resourceConfig,
    };

    // Check if permission already exists
    const existingPermission = await db
      .select()
      .from(permissions)
      .where(eq(permissions.name, name))
      .limit(1);

    if (existingPermission.length > 0) {
      throw new Error(`Permission with name '${name}' already exists`);
    }

    // Insert into database
    const [newPermission] = await db
      .insert(permissions)
      .values({
        ...permissionParams,
        defaultReward: permissionParams.defaultReward?.toString(),
        minReward: permissionParams.minReward?.toString(),
        maxReward: permissionParams.maxReward?.toString(),
      })
      .returning();

    console.log('\nPermission created successfully:', newPermission);

    // Update UI
    await addPermissionToUI(permissionParams);

    console.log('\nPermission has been created and UI has been updated.');

    return newPermission;
  } catch (error) {
    console.error('Error creating permission:', error);
    throw error;
  } finally {
    rl.close();
  }
}

export { createPermissionInteractive };
