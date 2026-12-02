-- AlterTable
ALTER TABLE "photos" ADD COLUMN     "bytes" INTEGER,
ADD COLUMN     "data" BYTEA,
ADD COLUMN     "mime_type" TEXT;

-- CreateTable
CREATE TABLE "collector_assignments" (
    "id" UUID NOT NULL,
    "collector_id" UUID NOT NULL,
    "estate_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collector_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "collector_assignments_collector_id_estate_id_key" ON "collector_assignments"("collector_id", "estate_id");

-- AddForeignKey
ALTER TABLE "collection_events" ADD CONSTRAINT "collection_events_collector_id_fkey" FOREIGN KEY ("collector_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collector_assignments" ADD CONSTRAINT "collector_assignments_collector_id_fkey" FOREIGN KEY ("collector_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collector_assignments" ADD CONSTRAINT "collector_assignments_estate_id_fkey" FOREIGN KEY ("estate_id") REFERENCES "estates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill for databases seeded before this migration (the pilot has one estate):
-- assign every existing collector to every existing estate. New setups assign explicitly.
INSERT INTO "collector_assignments" ("id", "collector_id", "estate_id")
SELECT gen_random_uuid(), u."id", e."id"
FROM "users" u CROSS JOIN "estates" e
WHERE u."role" = 'collector'
ON CONFLICT DO NOTHING;
