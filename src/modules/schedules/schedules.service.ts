import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { WorkSchedule, JourSemaine } from './entities/work-schedule.entity';
import { CreateWorkScheduleDto } from './dto/create-work-schedule.dto';
import { UpdateWorkScheduleDto } from './dto/update-work-schedule.dto';
import { User } from '../auth/entities/user.entity';

const JOURS_INDEX: JourSemaine[] = [
  JourSemaine.DIMANCHE,
  JourSemaine.LUNDI,
  JourSemaine.MARDI,
  JourSemaine.MERCREDI,
  JourSemaine.JEUDI,
  JourSemaine.VENDREDI,
  JourSemaine.SAMEDI,
];

@Injectable()
export class SchedulesService {
  constructor(
    @InjectRepository(WorkSchedule)
    private readonly scheduleRepository: Repository<WorkSchedule>,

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

  private timeToMinutes(hhmm: string): number {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  private async checkOverlap(
    employeId: number,
    entrepriseId: number,
    jour: JourSemaine,
    heureDebut: string,
    heureFin: string,
    excludeId?: number,
  ) {
    if (this.timeToMinutes(heureDebut) >= this.timeToMinutes(heureFin)) {
      throw new ConflictException("heureDebut doit être avant heureFin");
    }

    const qb = this.scheduleRepository
      .createQueryBuilder('s')
      .where('s.entrepriseId = :entrepriseId', { entrepriseId })
      .andWhere('s.employeId = :employeId', { employeId })
      .andWhere('s.jour = :jour', { jour })
      .andWhere('s.heureDebut < :heureFin', { heureFin })
      .andWhere('s.heureFin > :heureDebut', { heureDebut });

    if (excludeId) {
      qb.andWhere('s.id != :excludeId', { excludeId });
    }

    const conflict = await qb.getOne();
    if (conflict) {
      throw new ConflictException(
        'Ce créneau chevauche un horaire déjà défini pour cet employé ce jour-là',
      );
    }
  }

  async create(dto: CreateWorkScheduleDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const employe = await this.userRepository.findOne({
      where: { id: dto.employeId, entreprise: { id: user.entreprise.id } },
    });
    if (!employe) {
      throw new NotFoundException('Employé introuvable');
    }

    await this.checkOverlap(
      dto.employeId,
      user.entreprise.id,
      dto.jour,
      dto.heureDebut,
      dto.heureFin,
    );

    const schedule = this.scheduleRepository.create({
      jour: dto.jour,
      heureDebut: dto.heureDebut,
      heureFin: dto.heureFin,
      entreprise: user.entreprise,
      employe,
    });

    return this.scheduleRepository.save(schedule);
  }

  async findAll(userId: number, employeId?: number) {
    const user = await this.getUserWithEntreprise(userId);

    const qb = this.scheduleRepository
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.employe', 'employe')
      .where('s.entrepriseId = :entrepriseId', { entrepriseId: user.entreprise.id })
      .orderBy('s.jour', 'ASC')
      .addOrderBy('s.heureDebut', 'ASC');

    if (employeId) {
      qb.andWhere('s.employeId = :employeId', { employeId });
    }

    return qb.getMany();
  }

  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const schedule = await this.scheduleRepository.findOne({
      where: { id, entreprise: { id: user.entreprise.id } },
      relations: { employe: true },
    });

    if (!schedule) {
      throw new NotFoundException('Horaire introuvable');
    }
    return schedule;
  }

  async update(id: number, dto: UpdateWorkScheduleDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);
    const schedule = await this.findOne(id, userId);

    const jour = dto.jour ?? schedule.jour;
    const heureDebut = dto.heureDebut ?? schedule.heureDebut;
    const heureFin = dto.heureFin ?? schedule.heureFin;

    await this.checkOverlap(
      schedule.employe.id,
      user.entreprise.id,
      jour,
      heureDebut,
      heureFin,
      schedule.id,
    );

    schedule.jour = jour;
    schedule.heureDebut = heureDebut;
    schedule.heureFin = heureFin;

    return this.scheduleRepository.save(schedule);
  }

  async remove(id: number, userId: number) {
    const schedule = await this.findOne(id, userId);
    await this.scheduleRepository.remove(schedule);
    return { message: 'Horaire supprimé avec succès' };
  }

  /**
   * Vérifie que le créneau [dateHeure, dateHeure + dureeMinutes] tombe bien
   * dans un horaire de travail de l'employé, le jour correspondant.
   * Utilisé par AppointmentsService lors de la prise/modification de rendez-vous.
   */
  async estDansHoraires(
    employeId: number,
    entrepriseId: number,
    dateHeure: Date,
    dureeMinutes: number,
  ): Promise<boolean> {
    const jour = JOURS_INDEX[dateHeure.getDay()];
    const debutMinutes = dateHeure.getHours() * 60 + dateHeure.getMinutes();
    const finMinutes = debutMinutes + dureeMinutes;

    const schedules = await this.scheduleRepository.find({
      where: { employe: { id: employeId }, entreprise: { id: entrepriseId }, jour },
    });

    return schedules.some((s) => {
      const sDebut = this.timeToMinutes(s.heureDebut);
      const sFin = this.timeToMinutes(s.heureFin);
      return debutMinutes >= sDebut && finMinutes <= sFin;
    });
  }
}
