ALTER TABLE "documents" ADD COLUMN "fileKept" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "linkKept" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_kept_part_exists" CHECK ((not "documents"."fileKept" or "documents"."fileUrl" is not null)
        and (not "documents"."linkKept" or "documents"."link" is not null));