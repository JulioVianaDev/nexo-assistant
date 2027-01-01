import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Service desk (Nexo Assist): employees, help center, the simulated ticket
 * service and the agent conversations. Runs in every tenant schema via
 * runTenantMigrationsInSchema — never in public.
 */
export class AddServiceDesk1782627300000 implements MigrationInterface {
  name = 'AddServiceDesk1782627300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "employees" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "name" character varying NOT NULL,
        "email" character varying NOT NULL,
        "department" character varying NOT NULL,
        "kind" character varying(16) NOT NULL,
        "supportTeam" character varying,
        "deviceOs" character varying,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_employees_userId" UNIQUE ("userId"),
        CONSTRAINT "PK_employees" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "help_articles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" character varying NOT NULL,
        "title" character varying NOT NULL,
        "content" text NOT NULL,
        "keywords" text[] NOT NULL DEFAULT '{}',
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_help_articles_code" UNIQUE ("code"),
        CONSTRAINT "PK_help_articles" PRIMARY KEY ("id")
      )
    `);

    // --- simulated ticket service ---
    await queryRunner.query(
      `CREATE SEQUENCE "ticket_inc_seq" START WITH 20520`,
    );
    await queryRunner.query(
      `CREATE SEQUENCE "ticket_req_seq" START WITH 10450`,
    );
    await queryRunner.query(`
      CREATE TABLE "tickets" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "number" character varying NOT NULL,
        "requesterId" uuid NOT NULL,
        "type" character varying(8) NOT NULL,
        "title" character varying NOT NULL,
        "description" text NOT NULL,
        "category" character varying(16) NOT NULL,
        "priority" character varying(16) NOT NULL,
        "affected" character varying(16) NOT NULL,
        "status" character varying(32) NOT NULL,
        "idempotencyKey" character varying,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "lastSupportUpdateAt" TIMESTAMPTZ,
        "resolvedAt" TIMESTAMPTZ,
        CONSTRAINT "UQ_tickets_number" UNIQUE ("number"),
        CONSTRAINT "UQ_tickets_idempotencyKey" UNIQUE ("idempotencyKey"),
        CONSTRAINT "PK_tickets" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_tickets_requesterId" ON "tickets" ("requesterId")`,
    );
    await queryRunner.query(`
      CREATE TABLE "ticket_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "ticketId" uuid NOT NULL,
        "kind" character varying(16) NOT NULL,
        "description" text NOT NULL,
        "authorName" character varying NOT NULL,
        "idempotencyKey" character varying,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_ticket_events_idempotencyKey" UNIQUE ("idempotencyKey"),
        CONSTRAINT "PK_ticket_events" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ticket_events_ticket" FOREIGN KEY ("ticketId")
          REFERENCES "tickets" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_ticket_events_ticketId" ON "ticket_events" ("ticketId")`,
    );

    // --- agent conversations ---
    await queryRunner.query(`
      CREATE TABLE "assist_conversations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "requesterId" uuid NOT NULL,
        "mode" character varying(24) NOT NULL DEFAULT 'AGENT',
        "status" character varying(16) NOT NULL DEFAULT 'OPEN',
        "analystId" uuid,
        "analystName" character varying,
        "ticketNumber" character varying,
        "transferReason" character varying(32),
        "transferSummary" text,
        "transferredAt" TIMESTAMPTZ,
        "contactDueAt" TIMESTAMPTZ,
        "lastConfidence" real,
        "resolvedByAgent" boolean NOT NULL DEFAULT false,
        "sessionMessageCount" integer NOT NULL DEFAULT 0,
        "sessionStartedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "analystUnread" integer NOT NULL DEFAULT 0,
        "lastMessageAt" TIMESTAMPTZ,
        "lastMessagePreview" character varying,
        "lastMessageRole" character varying(16),
        "processingSince" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assist_conversations" PRIMARY KEY ("id")
      )
    `);
    // One open conversation per employee, even with two tabs racing.
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_assist_conversations_open" ON "assist_conversations" ("requesterId") WHERE "status" = 'OPEN'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_assist_conversations_requesterId" ON "assist_conversations" ("requesterId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_assist_conversations_queue" ON "assist_conversations" ("status", "mode", "lastMessageAt")`,
    );

    await queryRunner.query(`
      CREATE TABLE "assist_messages" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "conversationId" uuid NOT NULL,
        "role" character varying(16) NOT NULL,
        "authorName" character varying NOT NULL,
        "authorTeam" character varying,
        "content" text NOT NULL,
        "blocks" jsonb NOT NULL DEFAULT '[]',
        "decision" jsonb,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assist_messages" PRIMARY KEY ("id"),
        CONSTRAINT "FK_assist_messages_conversation" FOREIGN KEY ("conversationId")
          REFERENCES "assist_conversations" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_assist_messages_conversation" ON "assist_messages" ("conversationId", "createdAt")`,
    );

    await queryRunner.query(
      `CREATE SEQUENCE "assist_drafts_code_seq" START WITH 381`,
    );
    await queryRunner.query(`
      CREATE TABLE "assist_drafts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "conversationId" uuid NOT NULL,
        "code" integer NOT NULL DEFAULT nextval('assist_drafts_code_seq'),
        "kind" character varying(16) NOT NULL,
        "status" character varying(16) NOT NULL DEFAULT 'PENDING',
        "ticketNumber" character varying,
        "payload" jsonb NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assist_drafts" PRIMARY KEY ("id"),
        CONSTRAINT "FK_assist_drafts_conversation" FOREIGN KEY ("conversationId")
          REFERENCES "assist_conversations" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_assist_drafts_conversationId" ON "assist_drafts" ("conversationId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of [
      'assist_drafts',
      'assist_messages',
      'assist_conversations',
      'ticket_events',
      'tickets',
      'help_articles',
      'employees',
    ]) {
      await queryRunner.query(`DROP TABLE IF EXISTS "${table}"`);
    }
    for (const sequence of [
      'assist_drafts_code_seq',
      'ticket_inc_seq',
      'ticket_req_seq',
    ]) {
      await queryRunner.query(`DROP SEQUENCE IF EXISTS "${sequence}"`);
    }
  }
}
