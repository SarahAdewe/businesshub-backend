import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { Product } from '../../products/entities/product.entity';
import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { StockMovement } from './stock-movement.entity';

@Entity('stocks')
export class Stock {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 0 })
  quantity: number;

  @Column({ default: 5 })
  seuilAlerte: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Product, (product) => product.stock, { nullable: false })
  product: Product;

  @ManyToOne(() => Entreprise, (entreprise) => entreprise.stocks, { nullable: false })
  entreprise: Entreprise;

  @OneToMany(() => StockMovement, (movement) => movement.stock)
  movements: StockMovement[];
}