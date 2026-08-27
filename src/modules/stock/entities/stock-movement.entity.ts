import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';

import { Stock } from './stock.entity';
import { User } from '../../auth/entities/user.entity';

export enum MovementType {
  ENTRY = 'ENTRY',
  SORTIE = 'SORTIE',
  ADJUSTMENT = 'ADJUSTMENT',
}

@Entity('stock_movements')
export class StockMovement {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: MovementType,
  })
  type: MovementType;

  @Column()
  quantity: number;

  @Column({ nullable: true })
  reason: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Stock, (stock) => stock.movements, { nullable: false })
  stock: Stock;

  @ManyToOne(() => User, { nullable: true })
  user: User;
}