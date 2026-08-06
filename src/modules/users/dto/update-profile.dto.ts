import { IsOptional, IsString } from 'class-validator';

export class UpdateProfileDto {

  @IsOptional()
  @IsString()
  telephone?: string;

  @IsOptional()
  @IsString()
  adresse?: string;

  @IsOptional()
  @IsString()
  photo?: string;
}