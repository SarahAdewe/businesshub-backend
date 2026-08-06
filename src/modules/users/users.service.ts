import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from '../auth/entities/user.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';


@Injectable()
export class UsersService {

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}


  // Recherche utilisateur par email
  async findByEmail(email: string) {
    return await this.userRepository.findOne({
      where: { email },
      relations: {
  entreprise: true
}
    });
  }


  // Recherche utilisateur par ID
  async findById(id: number) {
    return await this.userRepository.findOne({
      where: { id },
     relations: {
  entreprise: true
}
    });
  }


  // Création d'un employé par un OWNER
  async createEmployee(
    createEmployeeDto: CreateEmployeeDto,
    ownerId: number,
  ) {

    const owner = await this.findById(ownerId);


    if (!owner) {
      throw new NotFoundException(
        'Utilisateur propriétaire introuvable',
      );
    }


    if (!owner.entreprise) {
      throw new NotFoundException(
        'Le propriétaire n’a pas d’entreprise associée',
      );
    }


    const existingUser = await this.findByEmail(
      createEmployeeDto.email,
    );


    if (existingUser) {
      throw new Error(
        'Cet email existe déjà',
      );
    }


    const hashedPassword = await bcrypt.hash(
      createEmployeeDto.password,
      10,
    );


    const employee = this.userRepository.create({

      nom: createEmployeeDto.nom,

      prenom: createEmployeeDto.prenom,

      email: createEmployeeDto.email,

      password: hashedPassword,

      role: 'EMPLOYEE',

      entreprise: owner.entreprise,

    });


    const savedEmployee =
      await this.userRepository.save(employee);



    // Ne pas retourner le mot de passe
    const { password, ...result } = savedEmployee;


    return result;

  }



  // Profil utilisateur connecté
  async getProfile(userId: number) {

    const user = await this.findById(userId);


    if (!user) {
      throw new NotFoundException(
        'Utilisateur introuvable',
      );
    }


    const { password, ...profile } = user;


    return profile;

  }

}