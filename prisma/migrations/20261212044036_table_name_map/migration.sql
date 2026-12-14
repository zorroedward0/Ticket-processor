/*
  Warnings:

  - You are about to drop the `ProcessedTicket` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Ticket` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `ProcessedTicket` DROP FOREIGN KEY `ProcessedTicket_ticketId_fkey`;

-- DropTable
DROP TABLE `ProcessedTicket`;

-- DropTable
DROP TABLE `Ticket`;

-- CreateTable
CREATE TABLE `processed_tickets` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `category` ENUM('ACCESO', 'FACTURACION', 'FALLA_TECNICA', 'OTRO') NOT NULL,
    `priority` ENUM('NORMAL', 'ALTA') NOT NULL,
    `review` BOOLEAN NOT NULL,
    `reason` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `ticketId` INTEGER NOT NULL,

    UNIQUE INDEX `processed_tickets_ticketId_key`(`ticketId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tickets` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `text` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `processed_tickets` ADD CONSTRAINT `processed_tickets_ticketId_fkey` FOREIGN KEY (`ticketId`) REFERENCES `tickets`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
