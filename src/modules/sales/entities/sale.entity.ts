import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { User } from '../../auth/entities/user.entity';
import { Client } from '../../clients/entities/client.entity';
import { SaleItem } from './sale-item.entity';


export enum SaleStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  reference: string;

  @Column({
    type: 'enum',
    enum: SaleStatus,
    default: SaleStatus.PENDING,
  })
  status: SaleStatus;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  totalHT: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  totalTVA: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  totalTTC: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  remise: number;

  @Column({ nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Entreprise, (entreprise) => entreprise.sales, { nullable: false })
  entreprise: Entreprise;

  @ManyToOne(() => User, { nullable: false })
  createdBy: User;

  @ManyToOne(() => Client, (client) => client.sales, { nullable: true })
  client: Client | null;

  @OneToMany(() => SaleItem, (item) => item.sale, { cascade: true })
  items: SaleItem[];
}