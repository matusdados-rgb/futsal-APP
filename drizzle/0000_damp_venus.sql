CREATE TABLE "attendances" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"team_id" text NOT NULL,
	"season_id" text NOT NULL,
	"event_id" text NOT NULL,
	"player_statuses" jsonb DEFAULT '{}' NOT NULL,
	"date" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clubs" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"logo" text,
	"admin_email" text NOT NULL,
	"active_season_id" text,
	"active_escaloes" jsonb DEFAULT '[]' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "equipment_records" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"team_id" text NOT NULL,
	"player_id" text NOT NULL,
	"season_id" text NOT NULL,
	"items" jsonb DEFAULT '{}' NOT NULL,
	"preferred_number" text
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"team_id" text NOT NULL,
	"season_id" text NOT NULL,
	"type" text NOT NULL,
	"is_home" boolean,
	"date" text NOT NULL,
	"time" text NOT NULL,
	"venue" text NOT NULL,
	"opponent_id" text,
	"departure_time" text,
	"meeting_time" text,
	"meeting_place" text,
	"call_up_ids" jsonb
);
--> statement-breakpoint
CREATE TABLE "match_stats" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"team_id" text NOT NULL,
	"season_id" text NOT NULL,
	"event_id" text NOT NULL,
	"starting_five_ids" jsonb DEFAULT '[]' NOT NULL,
	"events" jsonb DEFAULT '[]' NOT NULL,
	"player_minutes" jsonb
);
--> statement-breakpoint
CREATE TABLE "opponents" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"team_id" text NOT NULL,
	"name" text NOT NULL,
	"location" text,
	"contact_person" text,
	"phone" text,
	"email" text
);
--> statement-breakpoint
CREATE TABLE "player_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"team_id" text NOT NULL,
	"season_id" text NOT NULL,
	"player_id" text NOT NULL,
	"date" text NOT NULL,
	"ratings" jsonb DEFAULT '{}' NOT NULL,
	"notes" jsonb DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"team_id" text NOT NULL,
	"season_id" text NOT NULL,
	"category" text NOT NULL,
	"name" text NOT NULL,
	"gender" text NOT NULL,
	"birth_date" text NOT NULL,
	"phone" text,
	"email" text,
	"guardian_name" text,
	"guardian_contact" text,
	"fifa_number" text,
	"af_viana_number" text,
	"position" text,
	"staff_role" text,
	"preferred_foot" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "seasons" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"name" text NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" text PRIMARY KEY NOT NULL,
	"club_id" text NOT NULL,
	"escalao" text NOT NULL,
	"season_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"uid" text,
	"club_id" text,
	"team_ids" jsonb,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" text NOT NULL,
	"player_id" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"escaloes" jsonb,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "users_uid_unique" UNIQUE("uid")
);
