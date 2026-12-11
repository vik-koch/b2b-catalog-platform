CREATE TABLE "daily_counts" (
	"day" date NOT NULL,
	"kind" varchar(32) NOT NULL,
	"key" varchar(320) NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "daily_counts_kind_day_key_pk" PRIMARY KEY("kind","day","key")
);
