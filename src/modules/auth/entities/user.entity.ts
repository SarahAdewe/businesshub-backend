import {Entity,PrimaryGeneratedColumn,Column,CreateDateColumn,ManyToOne,} from 'typeorm';
import { Entreprise } from '../../entreprises/entities/entreprise.entity';
import { UserStatus } from '../../../common/enums/user-status.enum';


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

  // select: false = jamais renvoyé par défaut (find/findOne/relations),
  // il faut l'inclure explicitement via .addSelect('user.password') quand
  // on en a réellement besoin (ex: comparaison bcrypt au login).
  @Column({ select: false })
  password: string;

  @Column({
    type: 'enum',
    enum: ['OWNER', 'EMPLOYEE', 'ADMIN'],
    default: 'EMPLOYEE',
  })
  role: 'OWNER' | 'EMPLOYEE' | 'ADMIN';

  // Nouveau : statut du compte
  @Column({
  type: 'enum',
  enum: UserStatus,
  default: UserStatus.ACTIVE,
})
status: UserStatus;

  // Nouveau : téléphone
  @Column({ nullable: true })
  telephone: string;

  // Nouveau : adresse
  @Column({ nullable: true })
  adresse: string;

  // Nouveau : photo de profil
  @Column({ nullable: true })
  photo: string;

  // Nouveau : dernière connexion
  @Column({ type: 'timestamp', nullable: true })
  lastLogin: Date;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(
    () => Entreprise,
    (entreprise) => entreprise.users,
    { nullable: true },
  )
  entreprise: Entreprise;
}