import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';

import { OrderItem } from './order-item.entity';
import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { User } from '../../auth/entities/user.entity';

export enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  statut: OrderStatus;

  @Column('decimal', {
    precision: 12,
    scale: 2,
    default: 0,
  })
  prixTotal: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(
    () => Entreprise,
    (entreprise) => entreprise.orders,
    { nullable: false },
  )
  entreprise: Entreprise;

  @ManyToOne(() => User, { nullable: false })
  createdBy: User;

  @OneToMany(() => OrderItem, (item) => item.order, {
    cascade: false,
  })
  items: OrderItem[];
}