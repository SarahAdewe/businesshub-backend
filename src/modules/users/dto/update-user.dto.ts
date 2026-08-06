import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateUserDto {

  @IsOptional()
  @IsString()
  nom?: string;


  @IsOptional()
  @IsString()
  prenom?: string;


  @IsOptional()
  @IsEmail()
  email?: string;


  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

}