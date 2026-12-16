-- Fresh-production baseline for Neon ep-broad-moon (replaces 13 historical migrations).
-- See docs/deploy/neon-migration-p3009.md.

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "vector";

-- CreateEnum
CREATE TYPE "ExhibitionRegion" AS ENUM ('TAIPEI', 'TOKYO');

-- CreateEnum
CREATE TYPE "IdentityRoleName" AS ENUM ('organizer', 'admin');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "avatar" TEXT,
    "role" TEXT NOT NULL DEFAULT 'user',
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity_user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "identity_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity_session" (
    "id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "identity_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity_account" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMP(3),
    "refresh_token_expires_at" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "identity_account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity_verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "identity_verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity_jwks" (
    "id" TEXT NOT NULL,
    "public_key" TEXT NOT NULL,
    "private_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "expires_at" TIMESTAMP(3),
    "alg" TEXT,
    "crv" TEXT,

    CONSTRAINT "identity_jwks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity_passkey" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "public_key" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "credential_id" TEXT NOT NULL,
    "counter" INTEGER NOT NULL,
    "device_type" TEXT NOT NULL,
    "backed_up" BOOLEAN NOT NULL,
    "transports" TEXT,
    "created_at" TIMESTAMP(3),
    "aaguid" TEXT,

    CONSTRAINT "identity_passkey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_role" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" "IdentityRoleName" NOT NULL,
    "granted_by" TEXT,
    "granted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "max_attendees" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "form_id" TEXT,
    "data" JSONB,
    "region" "ExhibitionRegion",
    "timezone" TEXT,
    "source" TEXT,
    "source_url" TEXT,
    "external_id" TEXT,
    "content_hash" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "price_text" TEXT,
    "last_seen_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_embeddings" (
    "event_id" TEXT NOT NULL,
    "model" TEXT,
    "dimensions" INTEGER,
    "content_hash" TEXT,
    "embedding" vector,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "event_embeddings_pkey" PRIMARY KEY ("event_id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "data" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tickets" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'general',
    "status" TEXT NOT NULL DEFAULT 'issued',
    "checked_in_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forms" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "schema" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "forms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_kv" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portal_kv_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "identity_user_email_key" ON "identity_user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "identity_session_token_key" ON "identity_session"("token");

-- CreateIndex
CREATE INDEX "identity_session_user_id_idx" ON "identity_session"("user_id");

-- CreateIndex
CREATE INDEX "identity_account_user_id_idx" ON "identity_account"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "identity_account_provider_id_account_id_key" ON "identity_account"("provider_id", "account_id");

-- CreateIndex
CREATE INDEX "identity_verification_identifier_idx" ON "identity_verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "identity_passkey_credential_id_key" ON "identity_passkey"("credential_id");

-- CreateIndex
CREATE INDEX "identity_passkey_user_id_idx" ON "identity_passkey"("user_id");

-- CreateIndex
CREATE INDEX "user_role_user_id_idx" ON "user_role"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_role_user_id_role_key" ON "user_role"("user_id", "role");

-- CreateIndex
CREATE INDEX "events_region_idx" ON "events"("region");

-- CreateIndex
CREATE INDEX "events_last_seen_at_idx" ON "events"("last_seen_at");

-- CreateIndex
CREATE INDEX "events_status_idx" ON "events"("status");

-- CreateIndex
CREATE UNIQUE INDEX "events_source_external_id_key" ON "events"("source", "external_id");

-- CreateIndex
CREATE INDEX "orders_event_id_idx" ON "orders"("event_id");

-- CreateIndex
CREATE INDEX "orders_user_id_idx" ON "orders"("user_id");

-- CreateIndex
CREATE INDEX "tickets_order_id_idx" ON "tickets"("order_id");

-- CreateIndex
CREATE INDEX "tickets_event_id_idx" ON "tickets"("event_id");

-- CreateIndex
CREATE INDEX "portal_kv_expires_at_idx" ON "portal_kv"("expires_at");

-- AddForeignKey
ALTER TABLE "identity_session" ADD CONSTRAINT "identity_session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "identity_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity_account" ADD CONSTRAINT "identity_account_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "identity_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity_passkey" ADD CONSTRAINT "identity_passkey_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "identity_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "identity_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_embeddings" ADD CONSTRAINT "event_embeddings_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CJK-friendly exhibition search (portal + LINE)
CREATE OR REPLACE FUNCTION exhibition_search_tokens(input text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
AS $$
DECLARE
  normalized text;
  tokens text := '';
  i integer;
  len integer;
  ch text;
  nxt text;
  latin text := '';
BEGIN
  IF input IS NULL OR btrim(input) = '' THEN
    RETURN '';
  END IF;

  normalized := lower(regexp_replace(input, '\s+', ' ', 'g'));
  len := char_length(normalized);

  FOR i IN 1..len LOOP
    ch := substr(normalized, i, 1);
    IF ch ~ '[0-9a-z]' THEN
      latin := latin || ch;
    ELSE
      IF latin <> '' THEN
        tokens := tokens || ' ' || latin;
        latin := '';
      END IF;
      IF ch ~ '[一-龥ぁ-んァ-ンー㐀-䶿]' THEN
        tokens := tokens || ' ' || ch;
        IF i < len THEN
          nxt := substr(normalized, i + 1, 1);
          IF nxt ~ '[一-龥ぁ-んァ-ンー㐀-䶿]' THEN
            tokens := tokens || ' ' || ch || nxt;
          END IF;
        END IF;
      END IF;
    END IF;
  END LOOP;

  IF latin <> '' THEN
    tokens := tokens || ' ' || latin;
  END IF;

  RETURN btrim(regexp_replace(tokens, '\s+', ' ', 'g'));
END;
$$;

-- array_to_string() is STABLE; generated columns require IMMUTABLE expressions.
CREATE OR REPLACE FUNCTION exhibition_tags_for_search(tags text[])
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
AS $$
DECLARE
  result text := '';
  t text;
BEGIN
  IF tags IS NULL OR array_length(tags, 1) IS NULL THEN
    RETURN '';
  END IF;
  FOREACH t IN ARRAY tags LOOP
    IF t IS NULL OR btrim(t) = '' THEN
      CONTINUE;
    END IF;
    IF result <> '' THEN
      result := result || ' ';
    END IF;
    result := result || t;
  END LOOP;
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION exhibition_event_search_blob(
  p_title text,
  p_location text,
  p_description text,
  p_price_text text,
  p_tags text[]
)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT exhibition_search_tokens(
    coalesce(p_title, '') || ' ' ||
    coalesce(p_location, '') || ' ' ||
    coalesce(p_description, '') || ' ' ||
    coalesce(p_price_text, '') || ' ' ||
    exhibition_tags_for_search(p_tags)
  );
$$;

ALTER TABLE events
  ADD COLUMN search_document text
  GENERATED ALWAYS AS (
    exhibition_event_search_blob(title, location, description, price_text, tags)
  ) STORED;

ALTER TABLE events
  ADD COLUMN search_tsv tsvector
  GENERATED ALWAYS AS (
    to_tsvector(
      'simple'::regconfig,
      exhibition_event_search_blob(title, location, description, price_text, tags)
    )
  ) STORED;

CREATE INDEX "events_search_tsv_idx" ON events USING gin (search_tsv);
CREATE INDEX "events_search_document_trgm_idx" ON events USING gin (search_document gin_trgm_ops);
CREATE INDEX "events_title_trgm_idx" ON events USING gin (title gin_trgm_ops);
CREATE INDEX "events_location_trgm_idx" ON events USING gin (location gin_trgm_ops);
CREATE INDEX "events_tags_trgm_idx" ON events USING gin ((exhibition_tags_for_search(tags)) gin_trgm_ops);

COMMENT ON TABLE event_embeddings IS
  'Exhibition embeddings for hybrid FTS + cosine search. NULL embedding until provider backfill.';

-- Collector least-privilege role (password set by operator; see docs/runbooks/line-bot.md).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'event_collector') THEN
    CREATE ROLE event_collector NOINHERIT LOGIN;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO event_collector;
GRANT SELECT, INSERT, UPDATE ON TABLE public.events TO event_collector;
GRANT SELECT, INSERT, UPDATE ON TABLE public.event_embeddings TO event_collector;
REVOKE ALL ON TABLE public.users FROM event_collector;
REVOKE ALL ON TABLE public.forms FROM event_collector;
REVOKE ALL ON TABLE public.portal_kv FROM event_collector;
REVOKE ALL ON TABLE public.orders FROM event_collector;
REVOKE ALL ON TABLE public.tickets FROM event_collector;