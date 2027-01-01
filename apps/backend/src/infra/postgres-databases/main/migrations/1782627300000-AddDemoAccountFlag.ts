import { MigrationInterface, QueryRunner } from 'typeorm';

/** Marks seeded accounts that may log in with any password (demo only). */
export class AddDemoAccountFlag1782627300000
  implements MigrationInterface
{
  name = 'AddDemoAccountFlag1782627300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "is_demo_account" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "is_demo_account"`,
    );
  }
}
