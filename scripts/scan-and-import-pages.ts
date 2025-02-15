import { join, parse } from "path";
import { readdirSync, readFileSync } from "fs";
import { db } from "../server/db";
import { pages, pagePermissions, menuItems } from "../db/schema";

async function scanAndImportPages() {
  const pagesDir = join(process.cwd(), "client/src/pages");
  const existingPages = readdirSync(pagesDir, { withFileTypes: true });

  try {
    for (const entry of existingPages) {
      // Skip directories and non-tsx files
      if (entry.isDirectory() || !entry.name.endsWith(".tsx")) continue;

      const { name } = parse(entry.name);
      const filePath = join(pagesDir, entry.name);
      const fileContent = readFileSync(filePath, "utf-8");

      // Extract title from the first line comment if it exists
      const titleMatch = fileContent.match(/\/\/ Title: (.+)/);
      const title = titleMatch ? titleMatch[1] : name.replace(/-/g, " ");

      // Insert the page
      const [page] = await db
        .insert(pages)
        .values({
          title,
          slug: `/${name}`,
          description: `${title} page`,
          hasCustomCode: true,
          customCodePath: filePath,
          createdBy: 1, // Assuming admin user has ID 1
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
        url: `/${name}`,
        menuType: "main",
        permissionLevel: "guest",
        order: 0,
        active: true,
      });

      console.log(`Imported page: ${title}`);
    }

    console.log("Page import completed successfully!");
  } catch (error) {
    console.error("Error importing pages:", error);
    process.exit(1);
  }
}

scanAndImportPages();
