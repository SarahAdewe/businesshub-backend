import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Min } from 'class-validator';

export class CreateServiceDto {
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  dureeMinutes?: number;

  @IsNumber()
  @Min(0)
  prix: number;

  @IsOptional()
  @IsBoolean()
  estActif?: boolean;
}
