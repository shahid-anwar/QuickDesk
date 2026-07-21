-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "aiCitations" TEXT[] DEFAULT ARRAY[]::TEXT[];
