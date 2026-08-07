import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { User } from '../auth/entities/user.entity';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(
    createProductDto: CreateProductDto,
    userId: number,
  ) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: {
        entreprise: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    if (!user.entreprise) {
      throw new NotFoundException(
        'L\'utilisateur n\'est associé à aucune entreprise',
      );
    }

    const product = this.productRepository.create({
      ...createProductDto,
      entreprise: user.entreprise,
    });

    return this.productRepository.save(product);
  }
  async findAll(userId: number) {
  const user = await this.userRepository.findOne({
    where: { id: userId },
    relations: {
      entreprise: true,
    },
  });

  if (!user) {
    throw new NotFoundException('Utilisateur introuvable');
  }

  if (!user.entreprise) {
    throw new NotFoundException(
      'L\'utilisateur n\'est associé à aucune entreprise',
    );
  }

  return this.productRepository.find({
    where: {
      entreprise: {
        id: user.entreprise.id,
      },
    },
    relations: {
      entreprise: true,
    },
    order: {
      createdAt: 'DESC',
    },
  });
}
async findOne(id: number, userId: number) {
  const user = await this.userRepository.findOne({
    where: { id: userId },
    relations: {
      entreprise: true,
    },
  });

  if (!user || !user.entreprise) {
    throw new NotFoundException('Entreprise introuvable');
  }

  const product = await this.productRepository.findOne({
    where: {
      id,
      entreprise: {
        id: user.entreprise.id,
      },
    },
    relations: {
      entreprise: true,
    },
  });

  if (!product) {
    throw new NotFoundException('Produit introuvable');
  }

  return product;
}
async update(
  id: number,
  updateProductDto: UpdateProductDto,
  userId: number,
) {
  const user = await this.userRepository.findOne({
    where: { id: userId },
    relations: {
      entreprise: true,
    },
  });

  if (!user || !user.entreprise) {
    throw new NotFoundException('Entreprise introuvable');
  }

  const product = await this.productRepository.findOne({
    where: {
      id,
      entreprise: {
        id: user.entreprise.id,
      },
    },
  });

  if (!product) {
    throw new NotFoundException('Produit introuvable');
  }

  Object.assign(product, updateProductDto);

  return this.productRepository.save(product);
}
async remove(id: number, userId: number) {
  const user = await this.userRepository.findOne({
    where: { id: userId },
    relations: {
      entreprise: true,
    },
  });

  if (!user || !user.entreprise) {
    throw new NotFoundException('Entreprise introuvable');
  }

  const product = await this.productRepository.findOne({
    where: {
      id,
      entreprise: {
        id: user.entreprise.id,
      },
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