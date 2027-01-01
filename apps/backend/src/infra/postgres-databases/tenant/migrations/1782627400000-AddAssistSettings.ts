import { MigrationInterface, QueryRunner } from 'typeorm';

/** Agents and model provider keys edited in the admin panel. */
export class AddAssistSettings1782627400000 implements MigrationInterface {
  name = 'AddAssistSettings1782627400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "assist_agents" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(80) NOT NULL,
        "provider" character varying(16) NOT NULL,
        "model" character varying(120) NOT NULL,
        "effort" character varying(16) NOT NULL,
        "timeoutSeconds" integer NOT NULL,
        "minConfidence" integer NOT NULL,
        "sessionMessageLimit" integer NOT NULL,
        "extraInstructions" text NOT NULL DEFAULT '',
        "isActive" boolean NOT NULL DEFAULT false,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assist_agents" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_assist_agents_active" ON "assist_agents" ("isActive") WHERE "isActive"`,
    );
    await queryRunner.query(`
      CREATE TABLE "assist_provider_keys" (
        "provider" character varying(16) NOT NULL,
        "encryptedKey" text NOT NULL,
        "keyHint" character varying(8) NOT NULL,
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assist_provider_keys" PRIMARY KEY ("provider")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE IF EXISTS "assist_provider_keys"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "assist_agents"`);
  }
}
