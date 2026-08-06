import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from '../auth/entities/user.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserStatus } from '../../common/enums/user-status.enum';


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
  async findAllByEntreprise(ownerId: number) {

  const owner = await this.findById(ownerId);

  if (!owner) {
    throw new NotFoundException(
      'Utilisateur introuvable',
    );
  }

  if (!owner.entreprise) {
    throw new NotFoundException(
      'Aucune entreprise associée',
    );
  }

  const users = await this.userRepository.find({
    where: {
      entreprise: {
        id: owner.entreprise.id,
      },
    },
    relations: {
      entreprise: true,
    },
  });


  return users.map(user => {

    const { password, ...result } = user;

    return result;

  });

}
async updateEmployee(
  id: number,
  updateUserDto: UpdateUserDto,
) {

  const user = await this.userRepository.findOne({
    where: {
      id,
    },
  });

  if (!user) {
    throw new NotFoundException(
      'Utilisateur introuvable',
    );
  }


  Object.assign(user, updateUserDto);


  return await this.userRepository.save(user);

}
async removeEmployee(id: number) {

  const user = await this.userRepository.findOne({
    where: {
      id,
    },
  });


  if (!user) {
    throw new NotFoundException(
      'Utilisateur introuvable',
    );
  }


  await this.userRepository.remove(user);


  return {
    message: 'Employé supprimé avec succès',
  };

}
async updateProfile(userId: number, updateProfileDto: UpdateProfileDto) {

  const user = await this.userRepository.findOne({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundException('Utilisateur introuvable');
  }

  user.telephone = updateProfileDto.telephone ?? user.telephone;
  user.adresse = updateProfileDto.adresse ?? user.adresse;
  user.photo = updateProfileDto.photo ?? user.photo;

  return await this.userRepository.save(user);
}
async activateUser(id: number) {
  const user = await this.userRepository.findOne({
    where: { id },
  });

  if (!user) {
    throw new NotFoundException('Utilisateur introuvable');
  }

  user.status = UserStatus.ACTIVE;

  await this.userRepository.save(user);

  return {
    message: 'Utilisateur activé avec succès',
  };
}


async deactivateUser(id: number) {
  const user = await this.userRepository.findOne({
    where: { id },
  });

  if (!user) {
    throw new NotFoundException('Utilisateur introuvable');
  }

  user.status = UserStatus.INACTIVE;

  await this.userRepository.save(user);

  return {
    message: 'Utilisateur désactivé avec succès',
  };
}
async findOne(id: number) {
  const user = await this.userRepository.findOne({
    where: { id },
    relations: {
      entreprise: true,
    },
  });

  if (!user) {
    throw new NotFoundException('Utilisateur introuvable');
  }

  const { password, ...userWithoutPassword } = user;

  return userWithoutPassword;
}
async updateRole(id: number, role: 'OWNER' | 'EMPLOYEE' | 'ADMIN') {

  const user = await this.userRepository.findOne({
    where: { id },
  });

  if (!user) {
    throw new NotFoundException('Utilisateur introuvable');
  }

  user.role = role;

  await this.userRepository.save(user);

  return {
    message: 'Rôle utilisateur modifié avec succès',
    user: {
      id: user.id,
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      role: user.role,
    },
  };
}
}