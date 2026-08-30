import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToOne,
} from 'typeorm';
import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { Category } from '../../categories/entities/category.entity';
import { Stock } from '../../stock/entities/stock.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nom: string;

  @Column({ nullable: true })
  description: string;

  @Column('decimal', { precision: 12, scale: 2 })
  prix: number;

  @Column({ default: 0 })
  stockQuantity: number;  // Renommé pour éviter le conflit

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Entreprise, (entreprise) => entreprise.products, { nullable: false })
  entreprise: Entreprise;

  @ManyToOne(() => Category, (category) => category.products, { nullable: true })
  category: Category;

  @OneToOne(() => Stock, (stock) => stock.product)
  stock: Stock;
}