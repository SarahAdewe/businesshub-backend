import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { User } from '../auth/entities/user.entity';
import { Category } from '../categories/entities/category.entity';

/**
 * Service de gestion des produits
 * Contient toute la logique métier : création, lecture, modification, suppression
 */
@Injectable()
export class ProductsService {
  constructor(
    /**
     * Repository pour interagir avec la table 'products'
     */
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    /**
     * Repository pour interagir avec la table 'users'
     * Permet de récupérer l'utilisateur connecté et son entreprise
     */
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    /**
     * Repository pour interagir avec la table 'categories'
     * Permet de lier un produit à une catégorie
     */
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
    // On vérifie que la catégorie appartient bien à l'entreprise de l'utilisateur
    let category: Category | null = null;
    if (createProductDto.categoryId) {
      category = await this.categoryRepository.findOne({
        where: {
          id: createProductDto.categoryId,
          entreprise: { id: user.entreprise.id }, // Sécurité : uniquement les catégories de son entreprise
        },
      });
    }

    // 5. Créer le produit avec les données reçues
    const productData: any = {
  ...createProductDto,
  entreprise: user.entreprise,
};
if (category) {
  productData.category = category;
}

const product = this.productRepository.create(productData);

    // 6. Sauvegarder et retourner le produit
    return this.productRepository.save(product);
  }

  /**
   * Récupérer tous les produits de l'entreprise de l'utilisateur
   * @param userId - ID de l'utilisateur connecté
   * @returns Liste des produits de l'entreprise
   */
  async findAll(userId: number) {
    // 1. Récupérer l'utilisateur connecté avec son entreprise
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    // 2. Vérifier que l'utilisateur existe et a une entreprise
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    if (!user.entreprise) {
      throw new NotFoundException("L'utilisateur n'est associé à aucune entreprise");
    }

    // 3. Récupérer tous les produits de l'entreprise
    // On filtre par l'ID de l'entreprise pour que chaque entreprise ne voie que ses produits
    return this.productRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: { entreprise: true }, // Inclut les informations de l'entreprise dans la réponse
      order: { createdAt: 'DESC' }, // Les plus récents en premier
    });
  }

  /**
   * Récupérer un produit spécifique par son ID
   * Vérifie que le produit appartient bien à l'entreprise de l'utilisateur
   * @param id - ID du produit
   * @param userId - ID de l'utilisateur connecté
   * @returns Le produit trouvé
   */
  async findOne(id: number, userId: number) {
    // 1. Récupérer l'utilisateur connecté avec son entreprise
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    // 2. Vérifier que l'utilisateur existe et a une entreprise
    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    // 3. Récupérer le produit en vérifiant qu'il appartient bien à l'entreprise
    // Sécurité : un utilisateur ne peut pas voir les produits d'une autre entreprise
    const product = await this.productRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { entreprise: true },
    });

    // 4. Vérifier que le produit existe
    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    return product;
  }

  /**
   * Mettre à jour un produit
   * Vérifie que le produit appartient bien à l'entreprise de l'utilisateur
   * @param id - ID du produit à modifier
   * @param updateProductDto - Données à mettre à jour
   * @param userId - ID de l'utilisateur connecté
   * @returns Le produit mis à jour
   */
  async update(id: number, updateProductDto: UpdateProductDto, userId: number) {
    // 1. Récupérer l'utilisateur connecté avec son entreprise
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    // 2. Vérifier que l'utilisateur existe et a une entreprise
    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    // 3. Récupérer le produit en vérifiant qu'il appartient bien à l'entreprise
    const product = await this.productRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    // 4. Vérifier que le produit existe
    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    // 5. Appliquer les modifications (fusion des données)
    Object.assign(product, updateProductDto);

    // 6. Sauvegarder et retourner le produit mis à jour
    return this.productRepository.save(product);
  }

  /**
   * Supprimer un produit
   * Vérifie que le produit appartient bien à l'entreprise de l'utilisateur
   * @param id - ID du produit à supprimer
   * @param userId - ID de l'utilisateur connecté
   * @returns Message de confirmation
   */
  async remove(id: number, userId: number) {
    // 1. Récupérer l'utilisateur connecté avec son entreprise
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    // 2. Vérifier que l'utilisateur existe et a une entreprise
    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    // 3. Récupérer le produit en vérifiant qu'il appartient bien à l'entreprise
    const product = await this.productRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    // 4. Vérifier que le produit existe
    if (!product) {
      throw new NotFoundException('Produit introuvable');
    }

    // 5. Supprimer le produit
    await this.productRepository.remove(product);

    // 6. Retourner un message de confirmation
    return {
      message: 'Produit supprimé avec succès',
    };
  }
}