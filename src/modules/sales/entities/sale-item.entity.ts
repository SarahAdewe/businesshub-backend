import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
} from 'typeorm';

import { Sale } from './sale.entity';
import { Product } from '../../products/entities/product.entity';

@Entity('sale_items')
export class SaleItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  quantity: number;

  @Column('decimal', { precision: 12, scale: 2 })
  priceHT: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  remise: number;

  @Column('decimal', { precision: 12, scale: 2 })
  totalHT: number;

  @ManyToOne(() => Sale, (sale) => sale.items, { nullable: false })
  sale: Sale;

  @ManyToOne(() => Product, { nullable: false })
  product: Product;


}