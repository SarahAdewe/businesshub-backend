import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { Product } from '../products/entities/product.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

// Créer une commande
async create(createOrderDto: CreateOrderDto): Promise<Order> {
  if (!createOrderDto.items || createOrderDto.items.length === 0) {
    throw new BadRequestException(
      'Une commande doit contenir au moins un produit',
    );
  }

  let prixTotal = 0;
  const orderItems: OrderItem[] = [];

  // Vérifier les produits et calculer le total
  for (const itemDto of createOrderDto.items) {
    const product = await this.productRepository.findOne({
      where: {
        id: itemDto.productId,
      },
    });

    if (!product) {
      throw new NotFoundException(
        `Produit ${itemDto.productId} introuvable`,
      );
    }

    if (product.stock < itemDto.quantity) {
      throw new BadRequestException(
        `Stock insuffisant pour le produit ${product.nom}`,
      );
    }

    const prixUnitaire = Number(product.prix);

    prixTotal += prixUnitaire * itemDto.quantity;

    // Diminuer le stock
    product.stock -= itemDto.quantity;

    await this.productRepository.save(product);

    // Préparer l'élément de commande
    const orderItem = this.orderItemRepository.create({
      quantity: itemDto.quantity,
      prixUnitaire,
      product,
    });

    orderItems.push(orderItem);
  }

  // Créer la commande
  const order = this.orderRepository.create({
    statut: 'PENDING',
    prixTotal,
  });

  // Sauvegarder la commande d'abord
  const savedOrder = await this.orderRepository.save(order);

  // Associer les éléments à la commande
  for (const orderItem of orderItems) {
    orderItem.order = savedOrder;
    await this.orderItemRepository.save(orderItem);
  }

  // Retourner la commande complète
  return this.findOne(savedOrder.id);
}

  // Récupérer toutes les commandes
  async findAll(): Promise<Order[]> {
    return this.orderRepository.find({
      relations: {
  items: {
    product: true,
  },
},
      order: {
        createdAt: 'DESC',
      },
    });
  }

  // Récupérer une commande
 async findOne(id: number): Promise<Order> {
  const order = await this.orderRepository.findOne({
    where: { id },
    relations: {
      items: {
        product: true,
      },
    },
  });

  if (!order) {
    throw new NotFoundException(`Commande ${id} introuvable`);
  }

  return order;
}

  // Modifier le statut d'une commande
  async update(
    id: number,
    updateOrderDto: UpdateOrderDto,
  ): Promise<Order> {
    const order = await this.findOne(id);

    order.statut = updateOrderDto.statut;

    return this.orderRepository.save(order);
  }

  // Supprimer une commande
  async remove(id: number): Promise<void> {
    const order = await this.findOne(id);

    await this.orderRepository.remove(order);
  }
}