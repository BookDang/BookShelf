import { MigrationInterface, QueryRunner } from "typeorm";

// First migration (#34): search helpers, the Sprint 1 tables and the rights of
// the app account. Hand-written parts are marked; the rest was generated from
// the entities. Design: docs/architecture/database.md
export class InitialSchema1795953655109 implements MigrationInterface {
  name = "InitialSchema1795953655109";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Hand-written: accent-insensitive search (database.md section 5). Both
    // extensions are trusted, so the database owner (bookshelf_migrator) may
    // create them.
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS unaccent`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
    // unaccent() is only STABLE, so it cannot be used in an index. Pinning the
    // dictionary and schema makes the wrapper safe to declare IMMUTABLE.
    await queryRunner.query(`
            CREATE FUNCTION normalize_search_text(input text) RETURNS text
              LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
              RETURN lower(public.unaccent('public.unaccent'::regdictionary, input))
        `);

    // Generated from the entities
    await queryRunner.query(`
            CREATE TABLE "accounts" (
                "id" integer GENERATED ALWAYS AS IDENTITY NOT NULL,
                "email" character varying(254) NOT NULL,
                "full_name" character varying(100),
                "role" character varying(20) NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'PENDING_ACTIVATION',
                "password_hash" character varying(255),
                "activated_at" TIMESTAMP WITH TIME ZONE,
                "failed_login_count" smallint NOT NULL DEFAULT '0',
                "first_failed_login_at" TIMESTAMP WITH TIME ZONE,
                "login_blocked_until" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "version" integer NOT NULL,
                CONSTRAINT "uq_accounts_email" UNIQUE ("email"),
                CONSTRAINT "ck_accounts_active_password" CHECK (
                    "status" <> 'ACTIVE'
                    OR "password_hash" IS NOT NULL
                ),
                CONSTRAINT "ck_accounts_staff_full_name" CHECK (
                    "role" = 'MEMBER'
                    OR "full_name" IS NOT NULL
                ),
                CONSTRAINT "ck_accounts_status" CHECK (
                    "status" IN ('PENDING_ACTIVATION', 'ACTIVE', 'LOCKED')
                ),
                CONSTRAINT "ck_accounts_role" CHECK ("role" IN ('ADMIN', 'LIBRARIAN', 'MEMBER')),
                CONSTRAINT "ck_accounts_email_lowercase" CHECK ("email" = lower("email")),
                CONSTRAINT "pk_accounts" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "auth_tokens" (
                "id" integer GENERATED ALWAYS AS IDENTITY NOT NULL,
                "account_id" integer NOT NULL,
                "purpose" character varying(20) NOT NULL,
                "token_hash" character varying(64) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "used_at" TIMESTAMP WITH TIME ZONE,
                "revoked_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "uq_auth_tokens_token_hash" UNIQUE ("token_hash"),
                CONSTRAINT "ck_auth_tokens_purpose" CHECK ("purpose" IN ('ACTIVATION', 'PASSWORD_RESET')),
                CONSTRAINT "pk_auth_tokens" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_auth_tokens_active" ON "auth_tokens" ("account_id", "purpose")
            WHERE "used_at" IS NULL
                AND "revoked_at" IS NULL
        `);
    await queryRunner.query(`
            CREATE TABLE "sessions" (
                "id" integer GENERATED ALWAYS AS IDENTITY NOT NULL,
                "account_id" integer NOT NULL,
                "token_hash" character varying(64) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "last_activity_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                CONSTRAINT "uq_sessions_token_hash" UNIQUE ("token_hash"),
                CONSTRAINT "pk_sessions" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_sessions_account_id" ON "sessions" ("account_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_sessions_expires_at" ON "sessions" ("expires_at")
        `);
    await queryRunner.query(`
            CREATE TABLE "outbox_emails" (
                "id" integer GENERATED ALWAYS AS IDENTITY NOT NULL,
                "account_id" integer,
                "recipient_email" character varying(254) NOT NULL,
                "subject" character varying(255) NOT NULL,
                "body" text,
                "status" character varying(20) NOT NULL DEFAULT 'PENDING',
                "attempt_count" smallint NOT NULL DEFAULT '0',
                "next_attempt_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "last_error" character varying(1000),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "sent_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "ck_outbox_emails_body_cleared" CHECK (
                    "status" = 'PENDING'
                    OR "body" IS NULL
                ),
                CONSTRAINT "ck_outbox_emails_status" CHECK ("status" IN ('PENDING', 'SENT', 'FAILED')),
                CONSTRAINT "pk_outbox_emails" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_outbox_emails_pending" ON "outbox_emails" ("next_attempt_at")
            WHERE "status" = 'PENDING'
        `);
    await queryRunner.query(`
            CREATE TABLE "audit_logs" (
                "id" integer GENERATED ALWAYS AS IDENTITY NOT NULL,
                "actor_account_id" integer,
                "action" character varying(50) NOT NULL,
                "entity_type" character varying(50) NOT NULL,
                "entity_id" integer,
                "old_value" jsonb,
                "new_value" jsonb,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "pk_audit_logs" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_audit_logs_created_at" ON "audit_logs" ("created_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_audit_logs_entity" ON "audit_logs" ("entity_type", "entity_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_tokens"
            ADD CONSTRAINT "fk_auth_tokens_account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "sessions"
            ADD CONSTRAINT "fk_sessions_account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "outbox_emails"
            ADD CONSTRAINT "fk_outbox_emails_account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "audit_logs"
            ADD CONSTRAINT "fk_audit_logs_actor_account_id" FOREIGN KEY ("actor_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);

    // Hand-written: rights of the app account (database.md section 6). Default
    // privileges cover the tables later migrations create.
    await queryRunner.query(`
            ALTER DEFAULT PRIVILEGES IN SCHEMA public
              GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO bookshelf_app
        `);
    await queryRunner.query(`
            ALTER DEFAULT PRIVILEGES IN SCHEMA public
              GRANT USAGE, SELECT ON SEQUENCES TO bookshelf_app
        `);
    await queryRunner.query(`
            GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO bookshelf_app
        `);
    await queryRunner.query(`
            GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO bookshelf_app
        `);
    // NFR-05-08: the audit log cannot be changed through the application
    await queryRunner.query(`REVOKE UPDATE, DELETE ON audit_logs FROM bookshelf_app`);
    // The app never touches the migration history; TypeORM creates that table
    // with a SERIAL id, so its sequence was granted above too
    await queryRunner.query(`REVOKE ALL ON typeorm_migrations FROM bookshelf_app`);
    await queryRunner.query(`REVOKE ALL ON SEQUENCE typeorm_migrations_id_seq FROM bookshelf_app`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Hand-written: undo the default privileges; grants on dropped tables go
    // with the tables
    await queryRunner.query(`
            ALTER DEFAULT PRIVILEGES IN SCHEMA public
              REVOKE USAGE, SELECT ON SEQUENCES FROM bookshelf_app
        `);
    await queryRunner.query(`
            ALTER DEFAULT PRIVILEGES IN SCHEMA public
              REVOKE SELECT, INSERT, UPDATE, DELETE ON TABLES FROM bookshelf_app
        `);

    // Generated from the entities
    await queryRunner.query(`
            ALTER TABLE "audit_logs" DROP CONSTRAINT "fk_audit_logs_actor_account_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "outbox_emails" DROP CONSTRAINT "fk_outbox_emails_account_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "sessions" DROP CONSTRAINT "fk_sessions_account_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_tokens" DROP CONSTRAINT "fk_auth_tokens_account_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_audit_logs_entity"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_audit_logs_created_at"
        `);
    await queryRunner.query(`
            DROP TABLE "audit_logs"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_outbox_emails_pending"
        `);
    await queryRunner.query(`
            DROP TABLE "outbox_emails"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_sessions_expires_at"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_sessions_account_id"
        `);
    await queryRunner.query(`
            DROP TABLE "sessions"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_auth_tokens_active"
        `);
    await queryRunner.query(`
            DROP TABLE "auth_tokens"
        `);
    await queryRunner.query(`
            DROP TABLE "accounts"
        `);

    // Hand-written: search helpers
    await queryRunner.query(`DROP FUNCTION normalize_search_text(text)`);
    await queryRunner.query(`DROP EXTENSION pg_trgm`);
    await queryRunner.query(`DROP EXTENSION unaccent`);
  }
}
