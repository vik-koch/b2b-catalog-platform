CREATE TABLE "visitor_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tokenHash" varchar(64) NOT NULL,
	"fileKey" varchar(64) NOT NULL,
	"fileName" varchar(255) NOT NULL,
	"contentType" varchar(32) NOT NULL,
	"byteSize" integer NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"claimedAt" timestamp with time zone,
	CONSTRAINT "visitor_files_tokenHash_unique" UNIQUE("tokenHash")
);
--> statement-breakpoint
CREATE INDEX "visitor_files_unclaimed_idx" ON "visitor_files" USING btree ("createdAt") WHERE "visitor_files"."claimedAt" is null;