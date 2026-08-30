import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Stock } from './entities/stock.entity';
import { StockMovement, MovementType } from './entities/stock-movement.entity';
import { CreateStockMovementDto } from './dto/create-stock-movement.dto';
import { Product } from '../products/entities/product.entity';
import { User } from '../auth/entities/user.entity';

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
   * Récupérer tous les stocks de l'entreprise de l'utilisateur
   */
  async findAll(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    return this.stockRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: { product: true },
      order: { updatedAt: 'DESC' },
    });
  }

  /**
   * Récupérer un stock spécifique par son ID, avec son historique de mouvements
   */
  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const stock = await this.stockRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { product: true, movements: true },
    });

    if (!stock) {
      throw new NotFoundException('Stock introuvable');
    }

    return stock;
  }

  /**
   * Récupérer le stock d'un produit donné (le crée avec quantité 0 s'il n'existe pas encore)
   */
  private async getOrCreateStockForProduct(
    productId: number,
    userId: number,
  ): Promise<Stock> {
    const user = await this.getUserWithEntreprise(userId);

    const product = await this.productRepository.findOne({
      where: {
        id: productId,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    let stock = await this.stockRepository.findOne({
      where: { product: { id: product.id } },
      relations: { product: true },
    });

    if (!stock) {
      stock = this.stockRepository.create({
        quantity: 0,
        product,
        entreprise: user.entreprise,
      });
      stock = await this.stockRepository.save(stock);
    }

    return stock;
  }

  /**
   * Enregistrer un mouvement de stock (entrée, sortie, ajustement)
   * et mettre à jour la quantité en conséquence.
   */
  async createMovement(dto: CreateStockMovementDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);
    const stock = await this.getOrCreateStockForProduct(dto.productId, userId);

    switch (dto.type) {
      case MovementType.ENTRY:
        stock.quantity += dto.quantity;
        break;

      case MovementType.SORTIE:
        if (stock.quantity < dto.quantity) {
          throw new BadRequestException(
            `Stock insuffisant : quantité disponible ${stock.quantity}, demandée ${dto.quantity}`,
          );
        }
        stock.quantity -= dto.quantity;
        break;

      case MovementType.ADJUSTMENT:
        stock.quantity = dto.quantity;
        break;

      default:
        throw new BadRequestException('Type de mouvement invalide');
    }

    await this.stockRepository.save(stock);

    const movement = this.movementRepository.create({
      type: dto.type,
      quantity: dto.quantity,
      reason: dto.reason,
      stock,
      user,
    });

    await this.movementRepository.save(movement);

    return {
      stock,
      movement,
    };
  }

  /**
   * Lister l'historique des mouvements d'un stock donné
   */
  async findMovements(stockId: number, userId: number) {
    // Vérifie l'accès au stock (lève NotFoundException si hors périmètre)
    await this.findOne(stockId, userId);

    return this.movementRepository.find({
      where: { stock: { id: stockId } },
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
  }
}
