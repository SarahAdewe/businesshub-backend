import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';

import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { Category } from '../../categories/entities/category.entity';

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
  stock: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(
    () => Entreprise,
    (entreprise) => entreprise.products,
    { nullable: false },
  )
  entreprise: Entreprise;

@ManyToOne(() => Category, (category) => category.products, { nullable: true })
category: Category;
}