CREATE TABLE IF NOT EXISTS "TreeSpecies" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "region" "Region" NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TreeSpecies_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "TreeSpecies_region_isActive_sortOrder_idx"
ON "TreeSpecies"("region", "isActive", "sortOrder");

ALTER TABLE "Product"
ADD COLUMN IF NOT EXISTS "isGreenProgram" BOOLEAN NOT NULL DEFAULT false;
