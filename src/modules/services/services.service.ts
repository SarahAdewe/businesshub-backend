import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Service } from './entities/service.entity';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { User } from '../auth/entities/user.entity';

@Injectable()
export class ServicesService {
  constructor(
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private async getUserWithEntreprise(userId: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    if (!user.entreprise) {
      throw new NotFoundException("L'utilisateur n'est associé à aucune entreprise");
    }

    return user;
  }

  async create(dto: CreateServiceDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const existing = await this.serviceRepository.findOne({
      where: { nom: dto.nom, entreprise: { id: user.entreprise.id } },
    });

    if (existing) {
      throw new ConflictException('Une prestation avec ce nom existe déjà');
    }

    const service = this.serviceRepository.create({
      nom: dto.nom,
      description: dto.description,
      dureeMinutes: dto.dureeMinutes ?? 30,
      prix: dto.prix,
      estActif: dto.estActif ?? true,
      entreprise: user.entreprise,
    });

    return this.serviceRepository.save(service);
  }

  async findAll(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    return this.serviceRepository.find({
      where: { entreprise: { id: user.entreprise.id } },
      order: { nom: 'ASC' },
    });
  }

  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const service = await this.serviceRepository.findOne({
      where: { id, entreprise: { id: user.entreprise.id } },
    });

    if (!service) {
      throw new NotFoundException('Prestation introuvable');
    }

    return service;
  }

  async update(id: number, dto: UpdateServiceDto, userId: number) {
    const service = await this.findOne(id, userId);

    Object.assign(service, dto);

    return this.serviceRepository.save(service);
  }

  async remove(id: number, userId: number) {
    const service = await this.findOne(id, userId);

    await this.serviceRepository.remove(service);

    return { message: 'Prestation supprimée avec succès' };
  }
}
