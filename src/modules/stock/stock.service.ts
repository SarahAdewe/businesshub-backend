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
   * Créer un mouvement de stock (entrée, sortie, ajustement)
   */
  async createMovement(createDto: CreateStockMovementDto, userId: number) {
    // 1. Récupérer l'utilisateur
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
    }

    // 2. Récupérer le produit
    const product = await this.productRepository.findOne({
      where: { id: createDto.productId },
      relations: { entreprise: true },
    });

    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    // 3. Vérifier que le produit appartient à l'entreprise
    if (product.entreprise.id !== user.entreprise.id) {
      throw new BadRequestException('Ce produit n\'appartient pas à votre entreprise');
    }

    // 4. Récupérer ou créer le stock du produit
    let stock = await this.stockRepository.findOne({
      where: {
        product: { id: product.id },
        entreprise: { id: user.entreprise.id },
      },
      relations: { product: true, entreprise: true },
    });

    if (!stock) {
      // Créer un stock initial si inexistant
      stock = this.stockRepository.create({
        product,
        entreprise: user.entreprise,
        quantity: 0,
        seuilAlerte: 5,
      });
      await this.stockRepository.save(stock);
    }

    // 5. Vérifier que la sortie ne dépasse pas le stock disponible
    if (createDto.type === MovementType.SORTIE) {
      if (stock.quantity < createDto.quantity) {
        throw new BadRequestException(
          `Stock insuffisant. Disponible: ${stock.quantity}, Demandé: ${createDto.quantity}`
        );
      }
    }

    // 6. Mettre à jour la quantité du stock
    if (createDto.type === MovementType.ENTRY) {
      stock.quantity += createDto.quantity;
    } else if (createDto.type === MovementType.SORTIE) {
      stock.quantity -= createDto.quantity;
    } else if (createDto.type === MovementType.ADJUSTMENT) {
      stock.quantity = createDto.quantity;
    }

    await this.stockRepository.save(stock);

    // 7. Enregistrer le mouvement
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
   * Récupérer le stock d'un produit spécifique
   */
  async getStockByProduct(productId: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
    }

    const stock = await this.stockRepository.findOne({
      where: {
        product: { id: productId },
        entreprise: { id: user.entreprise.id },
      },
      relations: { product: true },
    });

    if (!stock) {
      throw new NotFoundException('Stock introuvable pour ce produit');
    }

    return stock;
  }

  /**
   * Récupérer tous les stocks de l'entreprise
   */
  async getAllStocks(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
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
   * Récupérer l'historique des mouvements d'un stock
   */
  async getMovements(stockId: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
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
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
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