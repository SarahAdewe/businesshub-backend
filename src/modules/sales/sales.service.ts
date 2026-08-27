import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Sale, SaleStatus } from './entities/sale.entity';
import { SaleItem } from './entities/sale-item.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { Product } from '../products/entities/product.entity';
import { Client } from '../clients/entities/client.entity';
import { User } from '../auth/entities/user.entity';

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,

    @InjectRepository(SaleItem)
    private readonly saleItemRepository: Repository<SaleItem>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createSaleDto: CreateSaleDto, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Utilisateur ou entreprise introuvable');
    }

    let client: Client | null = null;
    if (createSaleDto.clientId) {
      client = await this.clientRepository.findOne({
        where: {
          id: createSaleDto.clientId,
          entreprise: { id: user.entreprise.id },
        },
      });
      if (!client) {
        throw new NotFoundException('Client introuvable');
      }
    }

    const reference = `SALE-${Date.now()}`;

    const newSale = new Sale();
    newSale.reference = reference;
    newSale.status = SaleStatus.PENDING;
    newSale.totalHT = 0;
    newSale.totalTVA = 0;
    newSale.totalTTC = 0;
    newSale.remise = 0;
    newSale.notes = createSaleDto.notes || '';
    newSale.entreprise = user.entreprise;
    newSale.createdBy = user;
    if (client) {
      newSale.client = client;
    }
    newSale.items = [];

    const savedSale = await this.saleRepository.save(newSale);

    let totalHT = 0;
    let totalTTC = 0;
    const saleItems: SaleItem[] = [];

    for (const itemDto of createSaleDto.items) {
      const product = await this.productRepository.findOne({
        where: { id: itemDto.productId },
      });

      if (!product) {
        throw new NotFoundException(`Produit ${itemDto.productId} introuvable`);
      }

      const priceHT = Number(product.prix);
      const remise = itemDto.remise || 0;
      const totalHTItem = priceHT * itemDto.quantity;

      const saleItem = new SaleItem();
      saleItem.quantity = itemDto.quantity;
      saleItem.priceHT = priceHT;
      saleItem.remise = remise;
      saleItem.totalHT = totalHTItem;
      saleItem.sale = savedSale;
      saleItem.product = product;

      saleItems.push(saleItem);
      totalHT += totalHTItem;
      totalTTC += totalHTItem;
    }

    if (saleItems.length > 0) {
      await this.saleItemRepository.save(saleItems);
    }

    savedSale.totalHT = totalHT;
    savedSale.totalTVA = 0;
    savedSale.totalTTC = totalTTC;
    savedSale.items = saleItems;

    const result = await this.saleRepository.save(savedSale);
    const { items, ...saleWithoutItems } = result;

    // Exclure le password de createdBy
    if (saleWithoutItems.createdBy) {
      const { password, ...userWithoutPassword } = saleWithoutItems.createdBy;
      saleWithoutItems.createdBy = userWithoutPassword as any;
    }

    return saleWithoutItems;
  }

  async findAll(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const sales = await this.saleRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: { client: true, createdBy: true, items: { product: true } },
      order: { createdAt: 'DESC' },
    });

    return sales.map(sale => {
      const { items, ...saleWithoutItems } = sale;

      if (saleWithoutItems.createdBy) {
        const { password, ...userWithoutPassword } = saleWithoutItems.createdBy;
        saleWithoutItems.createdBy = userWithoutPassword as any;
      }

      return saleWithoutItems;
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

    const sale = await this.saleRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { client: true, createdBy: true, items: { product: true } },
    });

    if (!sale) {
      throw new NotFoundException('Vente introuvable');
    }

    const { items, ...saleWithoutItems } = sale;

    if (saleWithoutItems.createdBy) {
      const { password, ...userWithoutPassword } = saleWithoutItems.createdBy;
      saleWithoutItems.createdBy = userWithoutPassword as any;
    }

    return saleWithoutItems;
  }

  async update(id: number, updateSaleDto: UpdateSaleDto, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const sale = await this.saleRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!sale) {
      throw new NotFoundException('Vente introuvable');
    }

    if (updateSaleDto.status) {
      sale.status = updateSaleDto.status;
    }
    if (updateSaleDto.notes !== undefined) {
      sale.notes = updateSaleDto.notes;
    }

    const result = await this.saleRepository.save(sale);
    const { items, ...saleWithoutItems } = result;

    if (saleWithoutItems.createdBy) {
      const { password, ...userWithoutPassword } = saleWithoutItems.createdBy;
      saleWithoutItems.createdBy = userWithoutPassword as any;
    }

    return saleWithoutItems;
  }

  async remove(id: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const sale = await this.saleRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!sale) {
      throw new NotFoundException('Vente introuvable');
    }

    await this.saleRepository.remove(sale);

    return {
      message: 'Vente supprimée avec succès',
    };
  }
}