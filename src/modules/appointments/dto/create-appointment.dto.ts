import { IsDateString, IsInt, IsOptional, IsPositive, IsString } from 'class-validator';

export class CreateAppointmentDto {
  @IsInt()
  @IsPositive()
  clientId: number;

  @IsInt()
  @IsPositive()
  serviceId: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  employeId?: number;

  @IsDateString()
  dateHeure: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
