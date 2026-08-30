import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { Client } from '../clients/entities/client.entity';
import { Service } from '../services/entities/service.entity';
import { User } from '../auth/entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { SchedulesService } from '../schedules/schedules.service';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,

    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,

    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    private readonly notificationsService: NotificationsService,

    private readonly schedulesService: SchedulesService,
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
   * Vérifie qu'un employé n'a pas déjà un rendez-vous qui chevauche le créneau demandé.
   */
  private async checkConflict(
    employeId: number | undefined,
    entrepriseId: number,
    dateHeure: Date,
    dureeMinutes: number,
    excludeId?: number,
  ) {
    if (!employeId) return;

    const newEnd = new Date(dateHeure.getTime() + dureeMinutes * 60000);

    const qb = this.appointmentRepository
      .createQueryBuilder('a')
      .where('a.entrepriseId = :entrepriseId', { entrepriseId })
      .andWhere('a.employeId = :employeId', { employeId })
      .andWhere('a.status != :cancelled', { cancelled: AppointmentStatus.CANCELLED })
      .andWhere('a.dateHeure < :newEnd', { newEnd })
      .andWhere('DATE_ADD(a.dateHeure, INTERVAL a.dureeMinutes MINUTE) > :newStart', {
        newStart: dateHeure,
      });

    if (excludeId) {
      qb.andWhere('a.id != :excludeId', { excludeId });
    }

    const conflict = await qb.getOne();

    if (conflict) {
      throw new ConflictException(
        "Cet employé a déjà un rendez-vous sur ce créneau",
      );
    }
  }

  async create(dto: CreateAppointmentDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const client = await this.clientRepository.findOne({
      where: { id: dto.clientId, entreprise: { id: user.entreprise.id } },
    });
    if (!client) {
      throw new NotFoundException('Client introuvable');
    }

    const service = await this.serviceRepository.findOne({
      where: { id: dto.serviceId, entreprise: { id: user.entreprise.id } },
    });
    if (!service) {
      throw new NotFoundException('Prestation introuvable');
    }

    let employe: User | null = null;
    if (dto.employeId) {
      employe = await this.userRepository.findOne({
        where: { id: dto.employeId, entreprise: { id: user.entreprise.id } },
      });
      if (!employe) {
        throw new NotFoundException('Employé introuvable');
      }
    }

    const dateHeure = new Date(dto.dateHeure);
    if (isNaN(dateHeure.getTime())) {
      throw new BadRequestException('Date de rendez-vous invalide');
    }

    await this.checkConflict(
      dto.employeId,
      user.entreprise.id,
      dateHeure,
      service.dureeMinutes,
    );

    if (employe) {
      const dansHoraires = await this.schedulesService.estDansHoraires(
        employe.id,
        user.entreprise.id,
        dateHeure,
        service.dureeMinutes,
      );
      if (!dansHoraires) {
        throw new BadRequestException(
          "Ce créneau est en dehors des horaires de travail de l'employé",
        );
      }
    }

    const appointment = this.appointmentRepository.create({
      dateHeure,
      dureeMinutes: service.dureeMinutes,
      status: AppointmentStatus.PENDING,
      notes: dto.notes,
      entreprise: user.entreprise,
      client,
      service,
      employe,
      createdBy: user,
    });

    return this.appointmentRepository.save(appointment);
  }

  async findAll(userId: number, from?: string, to?: string) {
    const user = await this.getUserWithEntreprise(userId);

    const qb = this.appointmentRepository
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.client', 'client')
      .leftJoinAndSelect('a.service', 'service')
      .leftJoinAndSelect('a.employe', 'employe')
      .where('a.entrepriseId = :entrepriseId', { entrepriseId: user.entreprise.id })
      .orderBy('a.dateHeure', 'ASC');

    if (from) {
      qb.andWhere('a.dateHeure >= :from', { from: new Date(from) });
    }
    if (to) {
      qb.andWhere('a.dateHeure <= :to', { to: new Date(to) });
    }

    return qb.getMany();
  }

  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const appointment = await this.appointmentRepository.findOne({
      where: { id, entreprise: { id: user.entreprise.id } },
      relations: {
        client: true,
        service: true,
        employe: true,
        createdBy: true,
        entreprise: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Rendez-vous introuvable');
    }

    return appointment;
  }

  async update(id: number, dto: UpdateAppointmentDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);
    const appointment = await this.findOne(id, userId);

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Un rendez-vous annulé ne peut plus être modifié');
    }

    if (dto.clientId) {
      const client = await this.clientRepository.findOne({
        where: { id: dto.clientId, entreprise: { id: user.entreprise.id } },
      });
      if (!client) throw new NotFoundException('Client introuvable');
      appointment.client = client;
    }

    if (dto.serviceId) {
      const service = await this.serviceRepository.findOne({
        where: { id: dto.serviceId, entreprise: { id: user.entreprise.id } },
      });
      if (!service) throw new NotFoundException('Prestation introuvable');
      appointment.service = service;
      appointment.dureeMinutes = service.dureeMinutes;
    }

    if (dto.employeId !== undefined) {
      if (dto.employeId === null) {
        appointment.employe = null;
      } else {
        const employe = await this.userRepository.findOne({
          where: { id: dto.employeId, entreprise: { id: user.entreprise.id } },
        });
        if (!employe) throw new NotFoundException('Employé introuvable');
        appointment.employe = employe;
      }
    }

    if (dto.dateHeure) {
      const dateHeure = new Date(dto.dateHeure);
      if (isNaN(dateHeure.getTime())) {
        throw new BadRequestException('Date de rendez-vous invalide');
      }
      appointment.dateHeure = dateHeure;
    }

    if (dto.notes !== undefined) {
      appointment.notes = dto.notes;
    }

    const employeId = appointment.employe?.id;
    await this.checkConflict(
      employeId,
      user.entreprise.id,
      appointment.dateHeure,
      appointment.dureeMinutes,
      appointment.id,
    );

    if (employeId) {
      const dansHoraires = await this.schedulesService.estDansHoraires(
        employeId,
        user.entreprise.id,
        appointment.dateHeure,
        appointment.dureeMinutes,
      );
      if (!dansHoraires) {
        throw new BadRequestException(
          "Ce créneau est en dehors des horaires de travail de l'employé",
        );
      }
    }

    return this.appointmentRepository.save(appointment);
  }

  async confirm(id: number, userId: number) {
    const appointment = await this.findOne(id, userId);
    if (appointment.status !== AppointmentStatus.PENDING) {
      throw new BadRequestException('Seul un rendez-vous en attente peut être confirmé');
    }
    appointment.status = AppointmentStatus.CONFIRMED;
    const saved = await this.appointmentRepository.save(appointment);

    // Rappel programmé pour l'employé assigné (ou le créateur si pas d'employé)
    const destinataire = saved.employe ?? saved.createdBy;
    await this.notificationsService.createInternal({
      type: NotificationType.APPOINTMENT_CONFIRMED,
      title: 'Rendez-vous confirmé',
      message: `Le rendez-vous "${saved.service?.nom ?? ''}" du ${saved.dateHeure.toLocaleString('fr-FR')} avec ${saved.client?.nom ?? 'un client'} a été confirmé.`,
      entreprise: saved.entreprise,
      destinataire,
      scheduledFor: saved.dateHeure,
    });

    return saved;
  }

  async cancel(id: number, userId: number) {
    const appointment = await this.findOne(id, userId);
    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw new BadRequestException('Un rendez-vous terminé ne peut pas être annulé');
    }
    appointment.status = AppointmentStatus.CANCELLED;
    const saved = await this.appointmentRepository.save(appointment);

    const destinataire = saved.employe ?? saved.createdBy;
    await this.notificationsService.createInternal({
      type: NotificationType.APPOINTMENT_CANCELLED,
      title: 'Rendez-vous annulé',
      message: `Le rendez-vous "${saved.service?.nom ?? ''}" du ${saved.dateHeure.toLocaleString('fr-FR')} avec ${saved.client?.nom ?? 'un client'} a été annulé.`,
      entreprise: saved.entreprise,
      destinataire,
      scheduledFor: null,
    });

    return saved;
  }

  async complete(id: number, userId: number) {
    const appointment = await this.findOne(id, userId);
    if (appointment.status !== AppointmentStatus.CONFIRMED) {
      throw new BadRequestException('Seul un rendez-vous confirmé peut être marqué comme terminé');
    }
    appointment.status = AppointmentStatus.COMPLETED;
    return this.appointmentRepository.save(appointment);
  }

  async remove(id: number, userId: number) {
    const appointment = await this.findOne(id, userId);
    await this.appointmentRepository.remove(appointment);
    return { message: 'Rendez-vous supprimé avec succès' };
  }
}
