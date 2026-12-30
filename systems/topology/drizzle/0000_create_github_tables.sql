CREATE TABLE `github_installations` (
	`id` text PRIMARY KEY NOT NULL,
	`github_installation_id` text NOT NULL,
	`account_id` text NOT NULL,
	`account_login` text NOT NULL,
	`account_type` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `github_installations_github_installation_id_unique` ON `github_installations` (`github_installation_id`);--> statement-breakpoint
CREATE TABLE `github_repositories` (
	`id` text PRIMARY KEY NOT NULL,
	`github_repository_id` text NOT NULL,
	`installation_id` text NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`full_name` text NOT NULL,
	`default_branch` text NOT NULL,
	`working_directories` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`installation_id`) REFERENCES `github_installations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `github_repositories_github_repository_id_unique` ON `github_repositories` (`github_repository_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `github_repositories_full_name_unique` ON `github_repositories` (`full_name`);--> statement-breakpoint
CREATE TABLE `topologies` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`revision` text NOT NULL,
	`topology` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `topologies_owner_name_revision_unique` ON `topologies` (`owner`,`name`,`revision`);
