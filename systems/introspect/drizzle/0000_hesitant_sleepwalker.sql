CREATE TABLE `ci_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`source_system` text NOT NULL,
	`timestamp` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "ci_runs_source_system_check" CHECK("ci_runs"."source_system" in ('GITHUB', 'GITLAB', 'BITBUCKET'))
);
--> statement-breakpoint
CREATE TABLE `introspections` (
	`id` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`value` text NOT NULL,
	`timestamp` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "introspections_version_check" CHECK("introspections"."version" = 1),
	CONSTRAINT "introspections_value_json_check" CHECK(json_valid("introspections"."value"))
);
