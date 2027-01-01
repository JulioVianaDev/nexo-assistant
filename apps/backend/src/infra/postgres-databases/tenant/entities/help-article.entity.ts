import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { IHelpArticleEntity } from '@global-types/entities/help-article.entity-type';

@Entity('help_articles')
export class HelpArticleEntity implements IHelpArticleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', unique: true })
  code: string;

  @Column({ type: 'varchar' })
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'text', array: true, default: '{}' })
  keywords: string[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
