-- Add new permissions for notification templates
ALTER TYPE "PermissionNameType"
  ADD VALUE IF NOT EXISTS 'CREATE_NOTIFICATION_TEMPLATE';
ALTER TYPE "PermissionNameType"
  ADD VALUE IF NOT EXISTS 'UPDATE_NOTIFICATION_TEMPLATE';
ALTER TYPE "PermissionNameType"
  ADD VALUE IF NOT EXISTS 'GET_NOTIFICATION_TEMPLATE';
ALTER TYPE "PermissionNameType"
  ADD VALUE IF NOT EXISTS 'GET_NOTIFICATION_TEMPLATES';
ALTER TYPE "PermissionNameType"
  ADD VALUE IF NOT EXISTS 'BFF_GET_NOTIFICATION_TEMPLATES';
ALTER TYPE "PermissionNameType"
  ADD VALUE IF NOT EXISTS 'GET_NOTIFICATION_TEMPLATE_PARAMS';
ALTER TYPE "PermissionNameType"
  ADD VALUE IF NOT EXISTS 'BFF_GET_NOTIFICATION_HISTORIES';

-- Add columns to notification_service_notification_templates table
ALTER TABLE "notification_service_notification_templates"
  -- ADD COLUMN "code"     TEXT,
  -- ADD COLUMN "name"     TEXT,
  ADD COLUMN "metadata" JSONB;

-- Migrate existing subject and title to metadata (if columns exist)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'notification_service_notification_templates' 
    AND column_name = 'subject'
  ) THEN
    UPDATE "notification_service_notification_templates"
    SET "metadata" = jsonb_build_object(
      'subject', "subject",
      'title', "title"
    )
    WHERE ("subject" IS NOT NULL OR "title" IS NOT NULL);
    
    ALTER TABLE "notification_service_notification_templates"
      DROP COLUMN IF EXISTS "subject",
      DROP COLUMN IF EXISTS "title";
  END IF;
END $$;

-- Add unique constraint to notification_service_template_params table
-- Prevents duplicate internalKey for the same template
CREATE UNIQUE INDEX IF NOT EXISTS "unique_template_param" ON "notification_service_template_params" ("platform_id", "template_id", "internal_key");