import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { ManyToOne } from 'typeorm';

@Entity('users')
export class User {

  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nom: string;

  @Column()
  prenom: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column({
    type: 'enum',
    enum: ['OWNER', 'EMPLOYEE', 'ADMIN'],
    default: 'EMPLOYEE',
  })
  role: 'OWNER' | 'EMPLOYEE' | 'ADMIN';

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(
  () => Entreprise,
  (entreprise) => entreprise.users,
  { nullable: true }
)
entreprise: Entreprise;
}