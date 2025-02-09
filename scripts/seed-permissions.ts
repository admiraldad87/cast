
import { db } from "../db";
import { permissions, rolePermissions } from "../db/schema";

async function seedPermissions() {
  const permissionsList = [
    { name: 'admin.access', description: 'Access admin panel' },
    { name: 'categories.create', description: 'Create categories' },
    { name: 'categories.edit', description: 'Edit categories' },
    { name: 'categories.delete', description: 'Delete categories' },
    { name: 'casts.create', description: 'Create casts' },
    { name: 'casts.edit', description: 'Edit casts' },
    { name: 'casts.delete', description: 'Delete casts' },
  ];

  for (const perm of permissionsList) {
    await db.insert(permissions).values(perm).onConflictDoNothing();
  }

  const rolePerms = [
    { role: 'admin', permissions: ['admin.access', 'categories.create', 'categories.edit', 'categories.delete', 'casts.create', 'casts.edit', 'casts.delete'] },
    { role: 'creator', permissions: ['casts.create', 'casts.edit'] },
    { role: 'user', permissions: ['casts.create'] },
  ];

  for (const rolePerm of rolePerms) {
    const perms = await db.select().from(permissions).where(sql`name = ANY(${rolePerm.permissions})`);
    for (const perm of perms) {
      await db.insert(rolePermissions)
        .values({ role: rolePerm.role, permissionId: perm.id })
        .onConflictDoNothing();
    }
  }
}

seedPermissions().catch(console.error);
