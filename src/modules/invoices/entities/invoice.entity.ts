import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  JoinColumn,
} from 'typeorm';

import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { User } from '../../auth/entities/user.entity';
import { Sale } from '../../sales/entities/sale.entity';

export enum InvoiceStatus {
  ISSUED = 'ISSUED',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
}

@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  numero: string;

  @Column({
    type: 'enum',
    enum: InvoiceStatus,
    default: InvoiceStatus.ISSUED,
  })
  status: InvoiceStatus;

  // Montants figés au moment de l'émission (indépendants d'une modification
  // ultérieure de la vente, comme une vraie facture).
  @Column('decimal', { precision: 12, scale: 2 })
  montantHT: number;

  @Column('decimal', { precision: 12, scale: 2 })
  montantTVA: number;

  @Column('decimal', { precision: 12, scale: 2 })
  montantTTC: number;

  @CreateDateColumn()
  dateEmission: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Entreprise, { nullable: false })
  entreprise: Entreprise;

  @ManyToOne(() => User, { nullable: false })
  createdBy: User;

  @OneToOne(() => Sale, { nullable: false })
  @JoinColumn({ name: 'sale_id' })
  sale: Sale;
}
