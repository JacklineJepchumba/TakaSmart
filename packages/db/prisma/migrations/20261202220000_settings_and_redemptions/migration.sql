-- AlterTable
ALTER TABLE "redemptions" ADD COLUMN     "decided_at" TIMESTAMP(3),
ADD COLUMN     "decided_by" UUID;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "reminders_enabled" BOOLEAN NOT NULL DEFAULT true;
