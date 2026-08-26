import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
} from 'typeorm';

import { OrderItem } from './order-item.entity';
import { Client } from '../../clients/entities/client.entity';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    default: 'PENDING',
  })
  statut: string;

  @Column('decimal', {
    precision: 12,
    scale: 2,
    default: 0,
  })
  prixTotal: number;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @OneToMany(() => OrderItem, (item) => item.order, {
  cascade: false,
})
items: OrderItem[];

@ManyToOne(() => Client, (client) => client.orders, { nullable: true })
client: Client;

}