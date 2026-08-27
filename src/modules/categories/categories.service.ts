import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { User } from '../auth/entities/user.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,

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
   * Créer une nouvelle catégorie
   */
  async create(createCategoryDto: CreateCategoryDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const existing = await this.categoryRepository.findOne({
      where: {
        nom: createCategoryDto.nom,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (existing) {
      throw new ConflictException('Une catégorie avec ce nom existe déjà');
    }

    const category = this.categoryRepository.create({
      nom: createCategoryDto.nom,
      description: createCategoryDto.description,
      entreprise: user.entreprise,
    });

    return this.categoryRepository.save(category);
  }

  /**
   * Récupérer toutes les catégories de l'entreprise de l'utilisateur
   */
  async findAll(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    return this.categoryRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Récupérer une catégorie spécifique par son ID
   */
  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const category = await this.categoryRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { products: true },
    });

    if (!category) {
      throw new NotFoundException('Catégorie introuvable');
    }

    return category;
  }

  /**
   * Mettre à jour une catégorie
   */
  async update(id: number, updateCategoryDto: UpdateCategoryDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const category = await this.categoryRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!category) {
      throw new NotFoundException('Catégorie introuvable');
    }

    if (updateCategoryDto.nom !== undefined) {
      category.nom = updateCategoryDto.nom;
    }
    if (updateCategoryDto.description !== undefined) {
      category.description = updateCategoryDto.description;
    }

    return this.categoryRepository.save(category);
  }

  /**
   * Supprimer une catégorie
   */
  async remove(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const category = await this.categoryRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!category) {
      throw new NotFoundException('Catégorie introuvable');
    }

    await this.categoryRepository.remove(category);

    return {
      message: 'Catégorie supprimée avec succès',
    };
  }
}
