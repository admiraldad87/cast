-- Add new theme component columns to the themes table
ALTER TABLE "themes" ADD COLUMN IF NOT EXISTS "nav_menu_colors" JSONB;
ALTER TABLE "themes" ADD COLUMN IF NOT EXISTS "creek_container_colors" JSONB;
ALTER TABLE "themes" ADD COLUMN IF NOT EXISTS "icon_colors" JSONB;
ALTER TABLE "themes" ADD COLUMN IF NOT EXISTS "button_colors" JSONB;
ALTER TABLE "themes" ADD COLUMN IF NOT EXISTS "card_colors" JSONB;
ALTER TABLE "themes" ADD COLUMN IF NOT EXISTS "avatar_colors" JSONB;
ALTER TABLE "themes" ADD COLUMN IF NOT EXISTS "background_element_colors" JSONB;