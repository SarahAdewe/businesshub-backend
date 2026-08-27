import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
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

  /**
   * Récupère l'utilisateur connecté avec son entreprise, ou lève une exception.
   */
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

  /**
   * Créer un nouveau client
   */
  async create(createClientDto: CreateClientDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const existing = await this.clientRepository.findOne({
      where: {
        email: createClientDto.email,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (existing) {
      throw new ConflictException('Un client avec cet email existe déjà');
    }

    const client = this.clientRepository.create({
      ...createClientDto,
      entreprise: user.entreprise,
      createdBy: user,
    });

    return this.clientRepository.save(client);
  }

  /**
   * Récupérer tous les clients de l'entreprise de l'utilisateur
   */
  async findAll(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    return this.clientRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Récupérer un client spécifique par son ID
   */
  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const client = await this.clientRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { sales: true },
    });

    if (!client) {
      throw new NotFoundException('Client introuvable');
    }

    return client;
  }

  /**
   * Mettre à jour un client
   */
  async update(id: number, updateClientDto: UpdateClientDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const client = await this.clientRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!client) {
      throw new NotFoundException('Client introuvable');
    }

    if (
      updateClientDto.email !== undefined &&
      updateClientDto.email !== client.email
    ) {
      const existing = await this.clientRepository.findOne({
        where: {
          email: updateClientDto.email,
          entreprise: { id: user.entreprise.id },
        },
      });
      if (existing) {
        throw new ConflictException('Un client avec cet email existe déjà');
      }
    }

    Object.assign(client, updateClientDto);

    return this.clientRepository.save(client);
  }

  /**
   * Supprimer un client
   */
  async remove(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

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
