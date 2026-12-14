-- CreateEnum
CREATE TYPE "ProcessedTicketCategory" AS ENUM ('ACCESO', 'FACTURACION', 'FALLA_TECNICA', 'OTRO');

-- CreateEnum
CREATE TYPE "ProcessedTicketPriority" AS ENUM ('NORMAL', 'ALTA');

-- CreateTable
CREATE TABLE "processed_tickets" (
    "id" SERIAL NOT NULL,
    "category" "ProcessedTicketCategory" NOT NULL,
    "priority" "ProcessedTicketPriority" NOT NULL,
    "review" BOOLEAN NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ticketId" INTEGER NOT NULL,

    CONSTRAINT "processed_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tickets" (
    "id" SERIAL NOT NULL,
    "text" TEXT NOT NULL,
    "source_id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "processed_tickets_ticketId_key" ON "processed_tickets"("ticketId");

-- AddForeignKey
ALTER TABLE "processed_tickets" ADD CONSTRAINT "processed_tickets_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
