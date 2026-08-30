import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';

import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { User } from '../../auth/entities/user.entity';

export enum JourSemaine {
  LUNDI = 'LUNDI',
  MARDI = 'MARDI',
  MERCREDI = 'MERCREDI',
  JEUDI = 'JEUDI',
  VENDREDI = 'VENDREDI',
  SAMEDI = 'SAMEDI',
  DIMANCHE = 'DIMANCHE',
}

// Un créneau récurrent de travail pour un employé, un jour de la semaine donné.
// Un employé peut avoir plusieurs créneaux le même jour (ex: matin + après-midi).
@Entity('work_schedules')
export class WorkSchedule {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: JourSemaine })
  jour: JourSemaine;

  // Format 'HH:mm', ex: '08:00'
  @Column({ type: 'time' })
  heureDebut: string;

  // Format 'HH:mm', ex: '17:00'
  @Column({ type: 'time' })
  heureFin: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Entreprise, { nullable: false })
  entreprise: Entreprise;

  @ManyToOne(() => User, { nullable: false })
  employe: User;
}
