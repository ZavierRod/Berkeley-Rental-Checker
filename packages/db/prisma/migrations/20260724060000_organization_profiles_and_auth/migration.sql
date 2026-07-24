-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'MODERATOR', 'ADMINISTRATOR');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'DELETED');

-- CreateEnum
CREATE TYPE "AuthenticationProviderType" AS ENUM ('LOCAL');

-- CreateEnum
CREATE TYPE "AccountAuditAction" AS ENUM ('REGISTERED', 'LOGIN', 'LOGOUT', 'PROFILE_UPDATED', 'EXPORT_REQUESTED', 'DELETION_COMPLETED', 'ROLE_CHANGED');

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN "normalized_name" VARCHAR(240);

UPDATE "organizations"
SET "normalized_name" = trim(
  regexp_replace(
    regexp_replace(lower(replace("display_name", '&', ' and ')), '[^a-z0-9]+', ' ', 'g'),
    '[[:space:]]+',
    ' ',
    'g'
  )
);

ALTER TABLE "organizations" ALTER COLUMN "normalized_name" SET NOT NULL;

-- CreateTable
CREATE TABLE "organization_aliases" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "display_alias" VARCHAR(240) NOT NULL,
    "normalized_alias" VARCHAR(240) NOT NULL,
    "source_name" VARCHAR(160) NOT NULL,
    "source_url" VARCHAR(1000) NOT NULL,
    "reviewed_at" TIMESTAMPTZ(3),
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "organization_aliases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "normalized_email" VARCHAR(320) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "display_name" VARCHAR(120) NOT NULL,
    "locale" VARCHAR(20) NOT NULL DEFAULT 'en-US',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "authentication_identities" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "provider" "AuthenticationProviderType" NOT NULL,
    "provider_subject" VARCHAR(320) NOT NULL,
    "credential_hash" VARCHAR(500) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "authentication_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "last_used_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_audit_events" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action" "AccountAuditAction" NOT NULL,
    "actor" VARCHAR(160) NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organization_aliases_normalized_idx" ON "organization_aliases"("normalized_alias");

-- CreateIndex
CREATE UNIQUE INDEX "organization_aliases_organization_normalized_key" ON "organization_aliases"("organization_id", "normalized_alias");

-- CreateIndex
CREATE UNIQUE INDEX "users_normalized_email_key" ON "users"("normalized_email");

-- CreateIndex
CREATE INDEX "users_role_status_idx" ON "users"("role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_user_id_key" ON "user_profiles"("user_id");

-- CreateIndex
CREATE INDEX "auth_identities_user_id_idx" ON "authentication_identities"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "auth_identities_provider_subject_key" ON "authentication_identities"("provider", "provider_subject");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_token_hash_key" ON "user_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "user_sessions_user_expires_idx" ON "user_sessions"("user_id", "expires_at");

-- CreateIndex
CREATE INDEX "user_sessions_expiry_revoked_idx" ON "user_sessions"("expires_at", "revoked_at");

-- CreateIndex
CREATE INDEX "account_audit_user_created_idx" ON "account_audit_events"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "organizations_normalized_name_idx" ON "organizations"("normalized_name");

-- AddForeignKey
ALTER TABLE "organization_aliases" ADD CONSTRAINT "organization_aliases_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "authentication_identities" ADD CONSTRAINT "authentication_identities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_audit_events" ADD CONSTRAINT "account_audit_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Domain invariants that Prisma cannot express.
ALTER TABLE "organizations"
  ADD CONSTRAINT "organizations_normalized_name_check"
  CHECK (
    "normalized_name" = lower(trim("normalized_name"))
    AND "normalized_name" !~ '[^a-z0-9 ]'
    AND "normalized_name" !~ '  '
    AND length("normalized_name") > 0
  );

ALTER TABLE "organization_aliases"
  ADD CONSTRAINT "organization_aliases_normalized_check"
  CHECK (
    "normalized_alias" = lower(trim("normalized_alias"))
    AND "normalized_alias" !~ '[^a-z0-9 ]'
    AND "normalized_alias" !~ '  '
    AND length("normalized_alias") > 0
  );

ALTER TABLE "users"
  ADD CONSTRAINT "users_normalized_email_check"
  CHECK ("normalized_email" = lower(trim("normalized_email"))),
  ADD CONSTRAINT "users_deletion_state_check"
  CHECK (
    ("status" = 'ACTIVE' AND "deleted_at" IS NULL)
    OR ("status" = 'DELETED' AND "deleted_at" IS NOT NULL)
  );

ALTER TABLE "user_profiles"
  ADD CONSTRAINT "user_profiles_locale_check"
  CHECK ("locale" ~ '^[a-z]{2}(-[A-Z]{2})?$');

ALTER TABLE "authentication_identities"
  ADD CONSTRAINT "authentication_identities_credential_check"
  CHECK ("provider" <> 'LOCAL' OR "credential_hash" LIKE 'scrypt$%');

ALTER TABLE "user_sessions"
  ADD CONSTRAINT "user_sessions_token_hash_check"
  CHECK ("token_hash" ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT "user_sessions_expiry_check"
  CHECK ("expires_at" > "created_at"),
  ADD CONSTRAINT "user_sessions_revoked_check"
  CHECK ("revoked_at" IS NULL OR "revoked_at" >= "created_at");
