import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { User } from '../auth/entities/user.entity';
import { Product } from '../products/entities/product.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createOrderDto: CreateOrderDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const productIds = createOrderDto.items.map((item) => item.productId);

    const products = await this.productRepository.find({
      where: {
        id: In(productIds),
        entreprise: { id: user.entreprise.id },
      },
    });

    if (products.length !== new Set(productIds).size) {
      throw new NotFoundException(
        'Un ou plusieurs produits sont introuvables dans votre entreprise',
      );
    }

    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );

    const order = this.orderRepository.create({
      statut: OrderStatus.PENDING,
      prixTotal: 0,
      entreprise: user.entreprise,
      createdBy: user,
    });

    const savedOrder = await this.orderRepository.save(order);

    let prixTotal = 0;

    const orderItems = createOrderDto.items.map((itemDto) => {
      const product = productsById.get(itemDto.productId);

      if (!product) {
        throw new NotFoundException(
          `Produit ${itemDto.productId} introuvable`,
        );
      }

      const prixUnitaire = Number(product.prix);
      prixTotal += prixUnitaire * itemDto.quantity;

      return this.orderItemRepository.create({
        order: savedOrder,
        product,
        quantity: itemDto.quantity,
        prixUnitaire,
      });
    });

    await this.orderItemRepository.save(orderItems);

    savedOrder.prixTotal = prixTotal;
    await this.orderRepository.save(savedOrder);

    return this.findOne(savedOrder.id, userId);
  }

  async findAll(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    return this.orderRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: {
        items: { product: true },
        createdBy: true,
        entreprise: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    return this.findOrderForEntreprise(id, user.entreprise.id);
  }

  async update(id: number, updateOrderDto: UpdateOrderDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const order = await this.findOrderForEntreprise(
      id,
      user.entreprise.id,
    );

    order.statut = updateOrderDto.statut;

    return this.orderRepository.save(order);
  }

  async remove(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const order = await this.findOrderForEntreprise(
      id,
      user.entreprise.id,
    );

    await this.orderRepository.remove(order);

    return {
      message: 'Commande supprimée avec succès',
    };
  }

  private async getUserWithEntreprise(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
    }

    return user;
  }

  private async findOrderForEntreprise(id: number, entrepriseId: number) {
    const order = await this.orderRepository.findOne({
      where: {
        id,
        entreprise: { id: entrepriseId },
      },
      relations: {
        items: { product: true },
        createdBy: true,
        entreprise: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Commande introuvable');
    }

    return order;
  }
}