import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Stock } from './entities/stock.entity';
import { StockMovement, MovementType } from './entities/stock-movement.entity';
import { Product } from '../products/entities/product.entity';
import { User } from '../auth/entities/user.entity';
import { CreateStockMovementDto } from './dto/create-stock-movement.dto';

@Injectable()
export class StockService {
  constructor(
    @InjectRepository(Stock)
    private readonly stockRepository: Repository<Stock>,

    @InjectRepository(StockMovement)
    private readonly movementRepository: Repository<StockMovement>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Créer un mouvement de stock
   */
  async createMovement(createDto: CreateStockMovementDto, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
    }

    const product = await this.productRepository.findOne({
      where: { id: createDto.productId },
    });

    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    let stock = await this.stockRepository.findOne({
      where: {
        product: { id: product.id },
        entreprise: { id: user.entreprise.id },
      },
      relations: { product: true, entreprise: true },
    });

    if (!stock) {
      stock = this.stockRepository.create({
        product,
        entreprise: user.entreprise,
        quantity: 0,
        seuilAlerte: 5,
      });
      await this.stockRepository.save(stock);
    }

    if (createDto.type === MovementType.SORTIE) {
      if (stock.quantity < createDto.quantity) {
        throw new BadRequestException(
          `Stock insuffisant. Disponible: ${stock.quantity}, Demandé: ${createDto.quantity}`
        );
      }
    }

    if (createDto.type === MovementType.ENTRY) {
      stock.quantity += createDto.quantity;
    } else if (createDto.type === MovementType.SORTIE) {
      stock.quantity -= createDto.quantity;
    } else if (createDto.type === MovementType.ADJUSTMENT) {
      stock.quantity = createDto.quantity;
    }

    await this.stockRepository.save(stock);

    const movementData: any = {
      type: createDto.type,
      quantity: createDto.quantity,
      stock,
      user,
    };
    if (createDto.reason) {
      movementData.reason = createDto.reason;
    }

    const movement = this.movementRepository.create(movementData);
    await this.movementRepository.save(movement);

    return {
      message: 'Mouvement de stock enregistré avec succès',
      stock,
      movement,
    };
  }

  /**
   * Récupérer tous les stocks de l'entreprise
   */
  async findAll(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    return this.stockRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: { product: true },
      order: { updatedAt: 'DESC' },
    });
  }

  /**
   * Récupérer un stock par ID
   */
  async findOne(id: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const stock = await this.stockRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { product: true },
    });

    if (!stock) {
      throw new NotFoundException('Stock introuvable');
    }

    return stock;
  }

  /**
   * Récupérer les mouvements d'un stock
   */
  async findMovements(stockId: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const stock = await this.stockRepository.findOne({
      where: {
        id: stockId,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!stock) {
      throw new NotFoundException('Stock introuvable');
    }

    return this.movementRepository.find({
      where: { stock: { id: stockId } },
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Récupérer les produits en alerte (stock bas)
   */
  async getAlertStocks(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    return this.stockRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: { product: true },
      order: { quantity: 'ASC' },
    });
  }
}