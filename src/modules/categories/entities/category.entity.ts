import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { Product } from '../../products/entities/product.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nom: string;

  @Column({ nullable: true })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(
    () => Entreprise,
    (entreprise) => entreprise.categories,
    { nullable: false },
  )
  entreprise: Entreprise;

@OneToMany(() => Product, (product) => product.category)
products: Product[];
}