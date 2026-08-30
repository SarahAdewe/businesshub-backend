import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Notification, NotificationType } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { User } from '../auth/entities/user.entity';
import { Entreprise } from '../entreprises/entities/entreprise.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private async getUserWithEntreprise(userId: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }
    if (!user.entreprise) {
      throw new NotFoundException("L'utilisateur n'est associé à aucune entreprise");
    }
    return user;
  }

  /**
   * Création "manuelle" via l'API (tests, notifications système ponctuelles).
   */
  async create(dto: CreateNotificationDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const destinataire = await this.userRepository.findOne({
      where: { id: dto.destinataireId, entreprise: { id: user.entreprise.id } },
    });
    if (!destinataire) {
      throw new NotFoundException('Destinataire introuvable');
    }

    const notification = this.notificationRepository.create({
      type: dto.type,
      title: dto.title,
      message: dto.message,
      scheduledFor: dto.scheduledFor ? new Date(dto.scheduledFor) : null,
      entreprise: user.entreprise,
      destinataire,
    });

    return this.notificationRepository.save(notification);
  }

  /**
   * Création interne, appelée par d'autres modules (ex: AppointmentsService).
   * Pas de vérification de rôle ici : l'appelant est déjà un contexte serveur.
   */
  async createInternal(params: {
    type: NotificationType;
    title: string;
    message: string;
    entreprise: Entreprise;
    destinataire: User;
    scheduledFor?: Date | null;
  }) {
    const notification = this.notificationRepository.create({
      type: params.type,
      title: params.title,
      message: params.message,
      entreprise: params.entreprise,
      destinataire: params.destinataire,
      scheduledFor: params.scheduledFor ?? null,
    });
    return this.notificationRepository.save(notification);
  }

  async findAllForUser(userId: number, unreadOnly?: boolean) {
    const qb = this.notificationRepository
      .createQueryBuilder('n')
      .where('n.destinataireId = :userId', { userId })
      .orderBy('n.createdAt', 'DESC');

    if (unreadOnly) {
      qb.andWhere('n.isRead = false');
    }

    return qb.getMany();
  }

  async countUnread(userId: number) {
    const count = await this.notificationRepository.count({
      where: { destinataire: { id: userId }, isRead: false },
    });
    return { count };
  }

  async markAsRead(id: number, userId: number) {
    const notification = await this.notificationRepository.findOne({
      where: { id, destinataire: { id: userId } },
    });
    if (!notification) {
      throw new NotFoundException('Notification introuvable');
    }
    notification.isRead = true;
    return this.notificationRepository.save(notification);
  }

  async markAllAsRead(userId: number) {
    await this.notificationRepository
      .createQueryBuilder()
      .update(Notification)
      .set({ isRead: true })
      .where('destinataireId = :userId AND isRead = false', { userId })
      .execute();
    return { message: 'Toutes les notifications ont été marquées comme lues' };
  }

  async remove(id: number, userId: number) {
    const notification = await this.notificationRepository.findOne({
      where: { id, destinataire: { id: userId } },
    });
    if (!notification) {
      throw new NotFoundException('Notification introuvable');
    }
    await this.notificationRepository.remove(notification);
    return { message: 'Notification supprimée avec succès' };
  }
}
