import { Injectable, NotFoundException } from '@nestjs/common';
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

  // Créer une catégorie
  async create(createCategoryDto: CreateCategoryDto, userId: number) {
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

    const category = this.categoryRepository.create({
      ...createCategoryDto,
      entreprise: user.entreprise,
    });

    return this.categoryRepository.save(category);
  }

  // Récupérer toutes les catégories de l'entreprise
  async findAll(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    return this.categoryRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
      },
      relations: { entreprise: true },
      order: { createdAt: 'DESC' },
    });
  }

  // Récupérer une catégorie
  async findOne(id: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const category = await this.categoryRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
      relations: { entreprise: true },
    });

    if (!category) {
      throw new NotFoundException('Catégorie introuvable');
    }

    return category;
  }

  // Mettre à jour une catégorie
  async update(id: number, updateCategoryDto: UpdateCategoryDto, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

    const category = await this.categoryRepository.findOne({
      where: {
        id,
        entreprise: { id: user.entreprise.id },
      },
    });

    if (!category) {
      throw new NotFoundException('Catégorie introuvable');
    }

    Object.assign(category, updateCategoryDto);

    return this.categoryRepository.save(category);
  }

  // Supprimer une catégorie
  async remove(id: number, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { entreprise: true },
    });

    if (!user || !user.entreprise) {
      throw new NotFoundException('Entreprise introuvable');
    }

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

    return { message: 'Catégorie supprimée avec succès' };
  }
}