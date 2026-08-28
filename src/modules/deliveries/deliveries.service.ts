import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../auth/entities/user.entity';
import { Client } from '../clients/entities/client.entity';
import { Sale } from '../sales/entities/sale.entity';
import { CreateDeliveryDto } from './dto/create-delivery.dto';
import { UpdateDeliveryDto } from './dto/update-delivery.dto';
import { Delivery, DeliveryStatus } from './entities/delivery.entity';

@Injectable()
export class DeliveriesService {
  constructor(
    @InjectRepository(Delivery)
    private readonly deliveryRepository: Repository<Delivery>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,
  ) {}

  private async getUserWithEntreprise(userId: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
    }

    return user;
  }

  private async findClient(clientId: number, entrepriseId: number): Promise<Client> {
    const client = await this.clientRepository.findOne({
      where: { id: clientId, entreprise: { id: entrepriseId } },
    });

    if (!client) {
      throw new NotFoundException('Client introuvable');
    }

    return client;
  }

  private async findSale(saleId: number, entrepriseId: number): Promise<Sale> {
    const sale = await this.saleRepository.findOne({
      where: { id: saleId, entreprise: { id: entrepriseId } },
    });

    if (!sale) {
      throw new NotFoundException('Vente introuvable');
    }

    return sale;
  }

  private async findAssignee(userId: number, entrepriseId: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId, entreprise: { id: entrepriseId } },
    });

    if (!user) {
      throw new NotFoundException('Employé introuvable dans cette entreprise');
    }

    return user;
  }

  async create(dto: CreateDeliveryDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);
    const entrepriseId = user.entreprise.id;

    const client = dto.clientId
      ? await this.findClient(dto.clientId, entrepriseId)
      : null;
    const sale = dto.saleId ? await this.findSale(dto.saleId, entrepriseId) : null;
    const assignedTo = dto.assignedToUserId
      ? await this.findAssignee(dto.assignedToUserId, entrepriseId)
      : null;

    const delivery = this.deliveryRepository.create({
      trackingNumber: `DLV-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      recipientName: dto.recipientName,
      recipientPhone: dto.recipientPhone ?? client?.telephone ?? null,
      deliveryAddress: dto.deliveryAddress,
      notes: dto.notes ?? null,
      scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
      status: assignedTo ? DeliveryStatus.ASSIGNED : DeliveryStatus.PENDING,
      entreprise: user.entreprise,
      client,
      sale,
      createdBy: user,
      assignedTo,
    });

    return this.deliveryRepository.save(delivery);
  }

  async findAll(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    return this.deliveryRepository.find({
      where: { entreprise: { id: user.entreprise.id } },
      relations: { client: true, sale: true, createdBy: true, assignedTo: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);
    const delivery = await this.deliveryRepository.findOne({
      where: { id, entreprise: { id: user.entreprise.id } },
      relations: { client: true, sale: true, createdBy: true, assignedTo: true },
    });

    if (!delivery) {
      throw new NotFoundException('Livraison introuvable');
    }

    return delivery;
  }

  async update(id: number, dto: UpdateDeliveryDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);
    const delivery = await this.findOne(id, userId);
    const entrepriseId = user.entreprise.id;

    if (dto.clientId !== undefined) {
      delivery.client = await this.findClient(dto.clientId, entrepriseId);
    }

    if (dto.assignedToUserId !== undefined) {
      delivery.assignedTo = await this.findAssignee(dto.assignedToUserId, entrepriseId);
      if (delivery.status === DeliveryStatus.PENDING) {
        delivery.status = DeliveryStatus.ASSIGNED;
      }
    }

    if (dto.status !== undefined) {
      delivery.status = dto.status;
      delivery.deliveredAt = dto.status === DeliveryStatus.DELIVERED ? new Date() : null;
    }

    if (dto.recipientName !== undefined) delivery.recipientName = dto.recipientName;
    if (dto.recipientPhone !== undefined) delivery.recipientPhone = dto.recipientPhone;
    if (dto.deliveryAddress !== undefined) delivery.deliveryAddress = dto.deliveryAddress;
    if (dto.notes !== undefined) delivery.notes = dto.notes;
    if (dto.scheduledAt !== undefined) delivery.scheduledAt = new Date(dto.scheduledAt);

    return this.deliveryRepository.save(delivery);
  }

  async remove(id: number, userId: number) {
    const delivery = await this.findOne(id, userId);
    await this.deliveryRepository.remove(delivery);

    return { message: 'Livraison supprimée avec succès' };
  }
}
