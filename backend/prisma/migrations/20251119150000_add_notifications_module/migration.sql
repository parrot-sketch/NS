-- Notification & User Notification Preference foundation

-- Enums
CREATE TYPE "NotificationSeverity" AS ENUM ('INFO', 'WARNING', 'CRITICAL');
CREATE TYPE "NotificationChannel" AS ENUM ('IN_APP', 'EMAIL', 'SMS', 'WEBHOOK');
CREATE TYPE "NotificationStatus" AS ENUM ('UNREAD', 'READ', 'ARCHIVED');
CREATE TYPE "NotificationDigestFrequency" AS ENUM ('NONE', 'DAILY', 'WEEKLY');

-- Notifications table
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "severity" "NotificationSeverity" NOT NULL DEFAULT 'INFO',
    "channel" "NotificationChannel" NOT NULL DEFAULT 'IN_APP',
    "resource" TEXT,
    "resource_id" TEXT,
    "location_id" TEXT,
    "status" "NotificationStatus" NOT NULL DEFAULT 'UNREAD',
    "read_at" TIMESTAMP(3),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- User notification preferences table
CREATE TABLE "user_notification_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "email_enabled" BOOLEAN NOT NULL DEFAULT true,
    "sms_enabled" BOOLEAN NOT NULL DEFAULT false,
    "in_app_enabled" BOOLEAN NOT NULL DEFAULT true,
    "critical_via_email" BOOLEAN NOT NULL DEFAULT true,
    "critical_via_sms" BOOLEAN NOT NULL DEFAULT false,
    "digest_frequency" "NotificationDigestFrequency" NOT NULL DEFAULT 'DAILY',
    "channels" JSONB,

    CONSTRAINT "user_notification_preferences_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE UNIQUE INDEX "user_notification_preferences_user_id_key"
  ON "user_notification_preferences"("user_id");

CREATE INDEX "notifications_user_id_status_idx"
  ON "notifications"("user_id", "status");

CREATE INDEX "notifications_resource_idx"
  ON "notifications"("resource", "resource_id");

CREATE INDEX "notifications_location_id_idx"
  ON "notifications"("location_id");

CREATE INDEX "notifications_created_at_idx"
  ON "notifications"("created_at");

-- Foreign keys
ALTER TABLE "notifications"
  ADD CONSTRAINT "notifications_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "notifications"
  ADD CONSTRAINT "notifications_location_id_fkey"
  FOREIGN KEY ("location_id") REFERENCES "locations"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "user_notification_preferences"
  ADD CONSTRAINT "user_notification_preferences_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;



