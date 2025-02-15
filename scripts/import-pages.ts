import { join, parse } from "path";
import { readdirSync, readFileSync } from "fs";
import { db } from "../server/db";
import { pages, pagePermissions, menuItems, users } from "../db/schema";
import { eq } from "drizzle-orm";
import slugify from "slugify";

async function importPages() {
  const pagesDir = join(process.cwd(), "client/src/pages");
  const existingPages = readdirSync(pagesDir, { withFileTypes: true });

  try {
    // Get admin user
    const [adminUser] = await db.select().from(users).where(eq(users.isAdmin, true));

    if (!adminUser) {
      throw new Error("No admin user found in the database");
    }

    for (const entry of existingPages) {
      // Skip directories and non-tsx files
      if (entry.isDirectory() || !entry.name.endsWith(".tsx")) continue;

      // Skip special files like _app.tsx, index.tsx, etc.
      if (entry.name.startsWith("_") || entry.name === "index.tsx") continue;

      const { name } = parse(entry.name);
      const filePath = join(pagesDir, entry.name);
      const fileContent = readFileSync(filePath, "utf-8");

      // Extract title from the first line comment if it exists
      const titleMatch = fileContent.match(/\/\/ Title: (.+)/);
      const title = titleMatch ? titleMatch[1] : name.replace(/-/g, " ");
      const slug = `/${name.toLowerCase()}`;

      console.log(`Importing page: ${title} (${slug})`);

      try {
        // Insert the page
        const [page] = await db
          .insert(pages)
          .values({
            title,
            slug,
            description: `${title} page`,
            hasCustomCode: true,
            customCodePath: filePath,
            createdBy: adminUser.id,
          })
          .returning();

        // Insert default permissions (guest access enabled)
        await db.insert(pagePermissions).values({
          pageId: page.id,
          guestAccess: true,
        });

        // Add to main menu
        await db.insert(menuItems).values({
          label: title,
          url: slug,
          menuType: "main",
          permissionLevel: "guest",
          order: 0,
          active: true,
        });

        console.log(`✓ Successfully imported ${title}`);
      } catch (error: any) {
        // Log the error but continue with other pages
        console.error(`Failed to import ${title}:`, error.message);
      }
    }

    console.log("Page import completed successfully!");
  } catch (error) {
    console.error("Error importing pages:", error);
    process.exit(1);
  }
}

importPages();