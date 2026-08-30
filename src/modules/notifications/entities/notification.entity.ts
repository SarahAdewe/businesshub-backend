import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';

import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { User } from '../../auth/entities/user.entity';

export enum NotificationType {
  APPOINTMENT_REMINDER = 'APPOINTMENT_REMINDER',
  APPOINTMENT_CONFIRMED = 'APPOINTMENT_CONFIRMED',
  APPOINTMENT_CANCELLED = 'APPOINTMENT_CANCELLED',
  STOCK_ALERT = 'STOCK_ALERT',
  SYSTEM = 'SYSTEM',
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: NotificationType,
    default: NotificationType.SYSTEM,
  })
  type: NotificationType;

  @Column()
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ default: false })
  isRead: boolean;

  // Date à laquelle la notification doit être "déclenchée" (ex: rappel de RDV).
  // Pour une notification immédiate, égale à createdAt.
  @Column({ type: 'datetime', nullable: true })
  scheduledFor: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Entreprise, { nullable: false })
  entreprise: Entreprise;

  // Destinataire de la notification (employé ou owner)
  @ManyToOne(() => User, { nullable: false })
  destinataire: User;
}
