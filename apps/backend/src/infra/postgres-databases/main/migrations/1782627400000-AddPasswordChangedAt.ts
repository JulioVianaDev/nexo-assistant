import { MigrationInterface, QueryRunner } from 'typeorm';

/** Tokens issued before this moment stop working. */
export class AddPasswordChangedAt1782627400000
  implements MigrationInterface
{
  name = 'AddPasswordChangedAt1782627400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "password_changed_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "password_changed_at"`,
    );
  }
}
