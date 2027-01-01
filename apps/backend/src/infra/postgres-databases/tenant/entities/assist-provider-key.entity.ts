import {
  Column,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  AssistProvider,
  IAssistProviderKeyEntity,
} from '@global-types/entities/assist-settings.entity-type';

/** Model provider key - tenant DB. Stored encrypted (AES-256-GCM). */
@Entity('assist_provider_keys')
export class AssistProviderKeyEntity implements IAssistProviderKeyEntity {
  @PrimaryColumn({ type: 'varchar', length: 16 })
  provider: AssistProvider;

  @Column({ type: 'text' })
  encryptedKey: string;

  @Column({ type: 'varchar', length: 8 })
  keyHint: string;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
