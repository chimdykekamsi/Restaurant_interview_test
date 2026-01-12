/*
  Warnings:

  - The values [Reservation] on the enum `PayableItems` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OutboxEventType" ADD VALUE 'RESERVATION_CANCELLED';
ALTER TYPE "OutboxEventType" ADD VALUE 'PAYMENT_CONFIRMED';

-- AlterEnum
BEGIN;
CREATE TYPE "PayableItems_new" AS ENUM ('RESERVATION', 'WAITLIST');
ALTER TABLE "Transactions" ALTER COLUMN "payableItem" TYPE "PayableItems_new" USING ("payableItem"::text::"PayableItems_new");
ALTER TYPE "PayableItems" RENAME TO "PayableItems_old";
ALTER TYPE "PayableItems_new" RENAME TO "PayableItems";
DROP TYPE "public"."PayableItems_old";
COMMIT;

-- AlterEnum
ALTER TYPE "TransactionStatus" ADD VALUE 'REVERSED';

-- AlterTable
ALTER TABLE "Outbox" ALTER COLUMN "processedAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "claimedAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "Reservation" ALTER COLUMN "startTime" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "endTime" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "Restaurant" ALTER COLUMN "openingTime" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "closingTime" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "Table" ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "Transactions" ADD COLUMN     "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
ALTER COLUMN "paidAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "WaitList" ALTER COLUMN "startTime" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "endTime" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMPTZ,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMPTZ;
