import { z } from "zod";

export const menuItemSchema = z.object({
  id: z.number(),
  label: z.string().min(1, "Label is required"),
  url: z.string().min(1, "URL is required"),
  icon: z.string().optional().nullable(),
  menuType: z.enum(["main", "header", "admin"]),
  menu_parent: z.number().nullable(),
  order: z.number().default(0),
  active: z.boolean().default(true),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const insertMenuItemSchema = menuItemSchema.omit({ 
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type MenuItem = z.infer<typeof menuItemSchema>;
export type InsertMenuItem = z.infer<typeof insertMenuItemSchema>;
