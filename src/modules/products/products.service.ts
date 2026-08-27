import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { User } from '../auth/entities/user.entity';
import { Category } from '../categories/entities/category.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  /**
   * Créer un nouveau produit
   * @param createProductDto - Données du produit à créer
   * @param userId - ID de l'utilisateur connecté
   * @returns Le produit créé avec ses relations
   */
  async create(createProductDto: CreateProductDto, userId: number) {
    // 1. Récupérer l'utilisateur connecté avec son entreprise
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    // 2. Vérifier que l'utilisateur existe
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    // 3. Vérifier que l'utilisateur est bien associé à une entreprise
    if (!user.entreprise) {
      throw new NotFoundException("L'utilisateur n'est associé à aucune entreprise");
    }

    // 4. Si une catégorie est spécifiée, la récupérer
    let category: Category | null = null;
    if (createProductDto.categoryId) {
      category = await this.categoryRepository.findOne({
        where: {
          id: createProductDto.categoryId,
          entreprise: { id: user.entreprise.id },
        },
      });
    }

    // 5. Créer le produit avec les données reçues
    const productData: any = {
      nom: createProductDto.nom,
      description: createProductDto.description,
      prix: createProductDto.prix,
      stockQuantity: createProductDto.stock || 0,
      entreprise: user.entreprise,
      category: category || null,
    };

    const product = this.productRepository.create(productData);
    return this.productRepository.save(product);
  }

  /**
   * Récupérer tous les produits de l'entreprise de l'utilisateur
   * @param userId - ID de l'utilisateur connecté
   * @returns Liste des produits de l'entreprise
   */
  async findAll(userId: number) {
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

    return this.productRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: { entreprise: true, category: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Récupérer un produit spécifique par son ID
   * @param id - ID du produit
   * @param userId - ID de l'utilisateur connecté
   * @returns Le produit trouvé
   */
  async findOne(id: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const product = await this.productRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { entreprise: true, category: true },
    });

    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    return product;
  }

  /**
   * Mettre à jour un produit
   * @param id - ID du produit à modifier
   * @param updateProductDto - Données à mettre à jour
   * @param userId - ID de l'utilisateur connecté
   * @returns Le produit mis à jour
   */
  async update(id: number, updateProductDto: UpdateProductDto, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const product = await this.productRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    // Mise à jour des champs
    if (updateProductDto.nom !== undefined) {
      product.nom = updateProductDto.nom;
    }
    if (updateProductDto.description !== undefined) {
      product.description = updateProductDto.description;
    }
    if (updateProductDto.prix !== undefined) {
      product.prix = updateProductDto.prix;
    }
    if (updateProductDto.stock !== undefined) {
      product.stockQuantity = updateProductDto.stock;
    }

    return this.productRepository.save(product);
  }

  /**
   * Supprimer un produit
   * @param id - ID du produit à supprimer
   * @param userId - ID de l'utilisateur connecté
   * @returns Message de confirmation
   */
  async remove(id: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const product = await this.productRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    await this.productRepository.remove(product);

    return {
      message: 'Produit supprimé avec succès',
    };
  }
}