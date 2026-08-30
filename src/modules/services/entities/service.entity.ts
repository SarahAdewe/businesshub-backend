import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';

import { Entreprise } from '../../entreprises/entities/entreprise.entity';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nom: string;

  @Column({ nullable: true })
  description: string;

  // Durée standard de la prestation, en minutes
  @Column({ default: 30 })
  dureeMinutes: number;

  @Column('decimal', { precision: 12, scale: 2 })
  prix: number;

  @Column({ default: true })
  estActif: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Entreprise, { nullable: false })
  entreprise: Entreprise;
}
