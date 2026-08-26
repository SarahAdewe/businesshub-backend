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
import { Order } from '../../orders/entities/order.entity';

@Entity('clients')
export class Client {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nom: string;

  @Column()
  prenom: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  telephone: string;

  @Column({ nullable: true })
  adresse: string;

  @Column({ nullable: true })
  ville: string;

  @Column({ nullable: true })
  codePostal: string;

  @Column({ nullable: true })
  pays: string;

  @Column({ nullable: true })
  notes: string;

  @Column({ default: true })
  estActif: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Entreprise, (entreprise) => entreprise.clients, { nullable: false })
  entreprise: Entreprise;

  @ManyToOne(() => User, { nullable: true })
  createdBy: User;

  @OneToMany(() => Order, (order) => order.client)
  orders: Order[];
}