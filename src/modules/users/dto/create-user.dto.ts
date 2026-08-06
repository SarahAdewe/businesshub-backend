import { IsEmail, IsString } from 'class-validator';

export class CreateUserDto {

  @IsString()
  nom: string;

  @IsString()
  prenom: string;

  @IsEmail()
  email: string;

  @IsString()
  password: string;

}