/*
  Warnings:

  - Added the required column `source_id` to the `tickets` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `tickets` ADD COLUMN `source_id` VARCHAR(191) NOT NULL;
