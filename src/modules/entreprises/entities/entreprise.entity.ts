import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
import { OneToMany } from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Product } from '../../products/entities/product.entity';
import { Category } from '../../categories/entities/category.entity';
import { Stock } from '../../stock/entities/stock.entity';
import { Client } from '../../clients/entities/client.entity';

@Entity('entreprises')
export class Entreprise {

  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nom: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  telephone: string;

  @Column({ nullable: true })
  adresse: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(
  () => User,
  (user) => user.entreprise
)
users: User[];
@OneToMany(
  () => Product,
  (product) => product.entreprise,
)
products: Product[];

@OneToMany(() => Category, (category) => category.entreprise)
categories: Category[];

@OneToMany(() => Stock, (stock) => stock.entreprise)
stocks: Stock[];

@OneToMany(() => Client, (client) => client.entreprise)
clients: Client[];

}