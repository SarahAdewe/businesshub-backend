import { IsEnum, IsInt, Matches } from 'class-validator';
import { JourSemaine } from '../entities/work-schedule.entity';

const HEURE_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export class CreateWorkScheduleDto {
  @IsInt()
  employeId: number;

  @IsEnum(JourSemaine)
  jour: JourSemaine;

  @Matches(HEURE_REGEX, { message: "heureDebut doit être au format 'HH:mm'" })
  heureDebut: string;

  @Matches(HEURE_REGEX, { message: "heureFin doit être au format 'HH:mm'" })
  heureFin: string;
}
