import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';

import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { Client } from '../../clients/entities/client.entity';
import { Service } from '../../services/entities/service.entity';
import { User } from '../../auth/entities/user.entity';

export enum AppointmentStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

@Entity('appointments')
export class Appointment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'datetime' })
  dateHeure: Date;

  // Durée figée au moment de la prise de rendez-vous (copiée du service,
  // modifiable indépendamment ensuite si besoin)
  @Column()
  dureeMinutes: number;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.PENDING,
  })
  status: AppointmentStatus;

  @Column({ nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Entreprise, { nullable: false })
  entreprise: Entreprise;

  @ManyToOne(() => Client, { nullable: false })
  client: Client;

  @ManyToOne(() => Service, { nullable: false })
  service: Service;

  // L'employé assigné au rendez-vous (rôle EMPLOYEE ou OWNER)
  @ManyToOne(() => User, { nullable: true })
  employe: User | null;

  @ManyToOne(() => User, { nullable: false })
  createdBy: User;
}
