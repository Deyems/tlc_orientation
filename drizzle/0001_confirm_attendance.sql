ALTER TABLE `participants` ADD `confirmed_at` integer;--> statement-breakpoint
ALTER TABLE `participants` ADD `confirmed_by` text;--> statement-breakpoint
CREATE INDEX `participants_confirmed_at_idx` ON `participants` (`confirmed_at`);--> statement-breakpoint
-- Everyone recorded before staff confirmation existed already has a working QR pass: keep it working.
UPDATE `participants` SET `confirmed_at` = `created_at`, `confirmed_by` = 'before-confirmation-step' WHERE `confirmed_at` IS NULL;
