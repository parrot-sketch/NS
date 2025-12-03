-- Set existing users as email verified so they can still log in
-- This is a one-time migration for existing users
UPDATE "users" SET "email_verified" = true WHERE "email_verified" = false;

