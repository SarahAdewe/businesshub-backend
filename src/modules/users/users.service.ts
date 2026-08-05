import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from '../auth/entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { BadRequestException } from '@nestjs/common';

@Injectable()
export class UsersService {

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}


  async createEmployee(
    ownerId: number,
    createUserDto: CreateUserDto,
  ) {

    const owner = await this.userRepository.findOne({
  where: {
    id: ownerId,
  },
  relations: {
    entreprise: true,
  },
});

    if (!owner) {
      throw new NotFoundException('Propriétaire introuvable');
    }


    if (!owner.entreprise) {
      throw new NotFoundException(
        'Aucune entreprise associée à cet utilisateur',
      );
    }
    const existingUser = await this.userRepository.findOne({
  where: {
    email: createUserDto.email,
  },
});

if (existingUser) {
  throw new BadRequestException('Cet email existe déjà');
}

    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      10,
    );


    const employee = this.userRepository.create({
      nom: createUserDto.nom,
      prenom: createUserDto.prenom,
      email: createUserDto.email,
      password: hashedPassword,
      role: 'EMPLOYEE',
      entreprise: owner.entreprise,
    });


    return this.userRepository.save(employee);
  }
  async getProfile(userId: number) {

  const user = await this.userRepository.findOne({
    where: {
      id: userId,
    },
    relations: {
      entreprise: true,
    },
  });

  if (!user) {
    throw new NotFoundException('Utilisateur introuvable');
  }

  return {
    id: user.id,
    nom: user.nom,
    prenom: user.prenom,
    email: user.email,
    role: user.role,
    entreprise: user.entreprise,
  };
}

}