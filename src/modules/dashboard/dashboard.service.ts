import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, LessThanOrEqual, Repository } from 'typeorm';

import { Sale, SaleStatus } from '../sales/entities/sale.entity';
import { Stock } from '../stock/entities/stock.entity';
import { Client } from '../clients/entities/client.entity';
import { User } from '../auth/entities/user.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,

    @InjectRepository(Stock)
    private readonly stockRepository: Repository<Stock>,

    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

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

  private startOfToday(): Date {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private endOfToday(): Date {
    const d = new Date();
    d.setHours(23, 59, 59, 999);
    return d;
  }

  /**
   * Le bandeau "grand livre" du tableau de bord :
   * ventes du jour, ventes enregistrées, alertes stock, clients actifs.
   */
  async summary(userId: number) {
    const user = await this.getUserWithEntreprise(userId);
    const entrepriseId = user.entreprise.id;

    const ventesDuJour = await this.saleRepository.find({
      where: {
        entreprise: { id: entrepriseId },
        createdAt: Between(this.startOfToday(), this.endOfToday()),
      },
    });

    const ventesValides = ventesDuJour.filter((v) => v.status !== SaleStatus.CANCELLED);
    const totalVentesJour = ventesValides.reduce(
      (sum, v) => sum + Number(v.totalTTC),
      0,
    );

    const stocks = await this.stockRepository.find({
      where: { entreprise: { id: entrepriseId } },
      relations: { product: true },
    });

    const rupture = stocks.filter((s) => s.quantity <= 0);
    const bas = stocks.filter((s) => s.quantity > 0 && s.quantity <= s.seuilAlerte);

    const clientsActifs = await this.clientRepository.count({
      where: { entreprise: { id: entrepriseId }, estActif: true },
    });

    return {
      ventes: {
        totalTTC: totalVentesJour,
        nombre: ventesValides.length,
      },
      stock: {
        alertes: rupture.length + bas.length,
        rupture: rupture.length,
        bas: bas.length,
      },
      clients: {
        actifs: clientsActifs,
      },
    };
  }

  /**
   * Les dernières ventes enregistrées, pour le panneau "Ventes récentes".
   */
  async recentSales(userId: number, limit = 5) {
    const user = await this.getUserWithEntreprise(userId);

    return this.saleRepository.find({
      where: { entreprise: { id: user.entreprise.id } },
      relations: { client: true },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Les articles en stock bas ou en rupture, pour le panneau "Alertes stock".
   */
  async stockAlerts(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const stocks = await this.stockRepository.find({
      where: { entreprise: { id: user.entreprise.id } },
      relations: { product: true },
      order: { quantity: 'ASC' },
    });

    return stocks
      .filter((s) => s.quantity <= s.seuilAlerte)
      .map((s) => ({
        id: s.id,
        produit: s.product?.nom,
        quantity: s.quantity,
        seuilAlerte: s.seuilAlerte,
        niveau: s.quantity <= 0 ? 'rupture' : 'bas',
      }));
  }
}
