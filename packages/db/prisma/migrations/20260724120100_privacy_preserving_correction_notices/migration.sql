CREATE TABLE "user_notices" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "correction_id" UUID NOT NULL,
  "notice_type" VARCHAR(80) NOT NULL,
  "message" VARCHAR(1000) NOT NULL,
  "read_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_notices_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_notices_user_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "user_notices_user_correction_type_key"
  ON "user_notices" ("user_id", "correction_id", "notice_type");
CREATE INDEX "user_notices_user_read_created_idx"
  ON "user_notices" ("user_id", "read_at", "created_at");
