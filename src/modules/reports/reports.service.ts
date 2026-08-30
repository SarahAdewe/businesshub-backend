import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';

import { Sale, SaleStatus } from '../sales/entities/sale.entity';
import { Appointment, AppointmentStatus } from '../appointments/entities/appointment.entity';
import { Product } from '../products/entities/product.entity';
import { Stock } from '../stock/entities/stock.entity';
import { User } from '../auth/entities/user.entity';

export interface DateRange {
  from?: string;
  to?: string;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,

    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(Stock)
    private readonly stockRepository: Repository<Stock>,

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

  private resolveRange(range: DateRange): { from: Date; to: Date } {
    const to = range.to ? new Date(range.to) : new Date();
    const from = range.from
      ? new Date(range.from)
      : new Date(to.getFullYear(), to.getMonth(), 1);
    // Inclure toute la journée de fin
    to.setHours(23, 59, 59, 999);
    return { from, to };
  }

  /**
   * Rapport des ventes sur une période.
   */
  async ventes(userId: number, range: DateRange) {
    const user = await this.getUserWithEntreprise(userId);
    const { from, to } = this.resolveRange(range);

    const sales = await this.saleRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
        createdAt: Between(from, to),
      },
      relations: { client: true, items: { product: true }, createdBy: true },
      order: { createdAt: 'ASC' },
    });

    const lignes = sales.map((s) => ({
      reference: s.reference,
      date: s.createdAt,
      client: s.client ? `${s.client.prenom} ${s.client.nom}` : 'Client de passage',
      statut: s.status,
      totalHT: Number(s.totalHT),
      totalTVA: Number(s.totalTVA),
      totalTTC: Number(s.totalTTC),
      vendeur: `${s.createdBy?.prenom ?? ''} ${s.createdBy?.nom ?? ''}`.trim(),
    }));

    const totalTTC = lignes
      .filter((l) => l.statut !== SaleStatus.CANCELLED)
      .reduce((sum, l) => sum + l.totalTTC, 0);

    return { periode: { from, to }, lignes, totalTTC, nombre: lignes.length };
  }

  /**
   * Rapport des rendez-vous sur une période.
   */
  async rendezVous(userId: number, range: DateRange) {
    const user = await this.getUserWithEntreprise(userId);
    const { from, to } = this.resolveRange(range);

    const appointments = await this.appointmentRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
        dateHeure: Between(from, to),
      },
      relations: { client: true, service: true, employe: true },
      order: { dateHeure: 'ASC' },
    });

    const lignes = appointments.map((a) => ({
      date: a.dateHeure,
      client: a.client ? `${a.client.prenom} ${a.client.nom}` : '',
      service: a.service?.nom ?? '',
      employe: a.employe ? `${a.employe.prenom} ${a.employe.nom}` : 'Non assigné',
      statut: a.status,
      dureeMinutes: a.dureeMinutes,
    }));

    const repartition = {
      pending: lignes.filter((l) => l.statut === AppointmentStatus.PENDING).length,
      confirmed: lignes.filter((l) => l.statut === AppointmentStatus.CONFIRMED).length,
      completed: lignes.filter((l) => l.statut === AppointmentStatus.COMPLETED).length,
      cancelled: lignes.filter((l) => l.statut === AppointmentStatus.CANCELLED).length,
    };

    return { periode: { from, to }, lignes, repartition, nombre: lignes.length };
  }

  /**
   * État des stocks / produits (photo instantanée, pas de période).
   */
  async produits(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const products = await this.productRepository.find({
      where: { entreprise: { id: user.entreprise.id } },
      relations: { category: true, stock: true },
      order: { nom: 'ASC' },
    });

    const lignes = products.map((p) => ({
      nom: p.nom,
      categorie: p.category?.nom ?? 'Sans catégorie',
      prix: Number(p.prix),
      quantiteStock: p.stock?.quantity ?? 0,
      seuilAlerte: p.stock?.seuilAlerte ?? 0,
      enRupture: (p.stock?.quantity ?? 0) <= (p.stock?.seuilAlerte ?? 0),
    }));

    return {
      lignes,
      nombre: lignes.length,
      nombreEnRupture: lignes.filter((l) => l.enRupture).length,
    };
  }

  /**
   * Revenus agrégés par jour sur la période (ventes uniquement, hors rendez-vous
   * puisqu'ils n'ont pas encore de paiement rattaché dans le schéma actuel).
   */
  async revenus(userId: number, range: DateRange) {
    const user = await this.getUserWithEntreprise(userId);
    const { from, to } = this.resolveRange(range);

    const sales = await this.saleRepository.find({
      where: {
        entreprise: { id: user.entreprise.id },
        createdAt: Between(from, to),
      },
    });

    const valides = sales.filter((s) => s.status !== SaleStatus.CANCELLED);

    const parJour = new Map<string, number>();
    for (const s of valides) {
      const jour = s.createdAt.toISOString().slice(0, 10);
      parJour.set(jour, (parJour.get(jour) ?? 0) + Number(s.totalTTC));
    }

    const lignes = Array.from(parJour.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ date, total }));

    const totalPeriode = lignes.reduce((sum, l) => sum + l.total, 0);

    return { periode: { from, to }, lignes, totalPeriode };
  }
}
