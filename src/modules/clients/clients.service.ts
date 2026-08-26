import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Client } from './entities/client.entity';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { User } from '../auth/entities/user.entity';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createClientDto: CreateClientDto, userId: number) {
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

    const client = this.clientRepository.create({
      ...createClientDto,
      entreprise: user.entreprise,
      createdBy: user,
    });

    return this.clientRepository.save(client);
  }

  async findAll(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    return this.clientRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: { entreprise: true, createdBy: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const client = await this.clientRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { entreprise: true, createdBy: true },
    });

    if (!client) {
      throw new NotFoundException('Client introuvable');
    }

    return client;
  }

  async update(id: number, updateClientDto: UpdateClientDto, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const client = await this.clientRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!client) {
      throw new NotFoundException('Client introuvable');
    }

    Object.assign(client, updateClientDto);

    return this.clientRepository.save(client);
  }

  async remove(id: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const client = await this.clientRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!client) {
      throw new NotFoundException('Client introuvable');
    }

    await this.clientRepository.remove(client);

    return {
      message: 'Client supprimé avec succès',
    };
  }
}