import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Entreprise } from './entities/entreprise.entity';
import { User } from '../auth/entities/user.entity';
import { CreateEntrepriseDto } from './dto/create-entreprise.dto';
import { NotFoundException } from '@nestjs/common';

@Injectable()
export class EntreprisesService {

  constructor(
    @InjectRepository(Entreprise)
    private entrepriseRepository: Repository<Entreprise>,

    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(
    userId: number,
    createEntrepriseDto: CreateEntrepriseDto,
  ) {

    const entreprise = this.entrepriseRepository.create({
      ...createEntrepriseDto,
    });

    const savedEntreprise =
      await this.entrepriseRepository.save(entreprise);


    const user = await this.userRepository.findOne({
  where: {
    id: userId,
  },
});

if (!user) {
  throw new NotFoundException('Utilisateur introuvable');
}

user.entreprise = savedEntreprise;
user.role = 'OWNER';

await this.userRepository.save(user);

    return {
      message: 'Entreprise créée avec succès',
      entreprise: savedEntreprise,
      user,
    };
  }
}