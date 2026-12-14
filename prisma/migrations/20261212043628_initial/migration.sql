-- CreateTable
CREATE TABLE `ProcessedTicket` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `category` ENUM('ACCESO', 'FACTURACION', 'FALLA_TECNICA', 'OTRO') NOT NULL,
    `priority` ENUM('NORMAL', 'ALTA') NOT NULL,
    `review` BOOLEAN NOT NULL,
    `reason` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `ticketId` INTEGER NOT NULL,

    UNIQUE INDEX `ProcessedTicket_ticketId_key`(`ticketId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Ticket` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `text` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ProcessedTicket` ADD CONSTRAINT `ProcessedTicket_ticketId_fkey` FOREIGN KEY (`ticketId`) REFERENCES `Ticket`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
