import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import PDFDocument from 'pdfkit';
import type { Response } from 'express';

import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { Sale } from '../sales/entities/sale.entity';
import { User } from '../auth/entities/user.entity';

@Injectable()
export class InvoicesService {
  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,

    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,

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

  /**
   * Émettre une facture à partir d'une vente existante.
   * Les montants sont figés au moment de l'émission.
   */
  async create(dto: CreateInvoiceDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const sale = await this.saleRepository.findOne({
      where: {
        id: dto.saleId,
        entreprise: { id: user.entreprise.id },
      },
      relations: { client: true, items: { product: true } },
    });

    if (!sale) {
      throw new NotFoundException('Vente introuvable');
    }

    const existing = await this.invoiceRepository.findOne({
      where: { sale: { id: sale.id } },
    });

    if (existing) {
      throw new ConflictException('Cette vente a déjà une facture émise');
    }

    const invoice = this.invoiceRepository.create({
      numero: `FAC-${Date.now()}`,
      status: InvoiceStatus.ISSUED,
      montantHT: sale.totalHT,
      montantTVA: sale.totalTVA,
      montantTTC: sale.totalTTC,
      entreprise: user.entreprise,
      createdBy: user,
      sale,
    });

    return this.invoiceRepository.save(invoice);
  }

  async findAll(userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    return this.invoiceRepository.find({
      where: { entreprise: { id: user.entreprise.id } },
      relations: { sale: { client: true } },
      order: { dateEmission: 'DESC' },
    });
  }

  async findOne(id: number, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const invoice = await this.invoiceRepository.findOne({
      where: { id, entreprise: { id: user.entreprise.id } },
      relations: { sale: { client: true, items: { product: true } }, createdBy: true },
    });

    if (!invoice) {
      throw new NotFoundException('Facture introuvable');
    }

    return invoice;
  }

  async update(id: number, dto: UpdateInvoiceDto, userId: number) {
    const user = await this.getUserWithEntreprise(userId);

    const invoice = await this.invoiceRepository.findOne({
      where: { id, entreprise: { id: user.entreprise.id } },
    });

    if (!invoice) {
      throw new NotFoundException('Facture introuvable');
    }

    if (invoice.status === InvoiceStatus.CANCELLED) {
      throw new BadRequestException('Une facture annulée ne peut plus être modifiée');
    }

    invoice.status = dto.status;

    return this.invoiceRepository.save(invoice);
  }

  /**
   * Générer le PDF de la facture et l'écrire directement dans la réponse HTTP.
   */
  async streamPdf(id: number, userId: number, res: Response) {
    const invoice = await this.findOne(id, userId);
    const sale = invoice.sale;
    const entreprise = invoice.entreprise;

    const doc = new PDFDocument({ size: 'A4', margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${invoice.numero}.pdf"`,
    );

    doc.pipe(res);

    // --- En-tête ---
    doc.fontSize(20).text(entreprise?.nom || 'Entreprise', { continued: false });
    if (entreprise?.adresse) doc.fontSize(9).fillColor('#555').text(entreprise.adresse);
    if (entreprise?.telephone) doc.fontSize(9).fillColor('#555').text(entreprise.telephone);
    doc.moveDown(1.5);

    doc.fillColor('#000').fontSize(16).text(`Facture ${invoice.numero}`);
    doc.fontSize(9).fillColor('#555')
      .text(`Émise le ${new Date(invoice.dateEmission).toLocaleDateString('fr-FR')}`)
      .text(`Référence vente : ${sale.reference}`)
      .text(`Statut : ${invoice.status}`);
    doc.moveDown(1);

    // --- Client ---
    doc.fillColor('#000').fontSize(11).text('Facturé à :', { underline: true });
    if (sale.client) {
      doc.fontSize(10)
        .text(`${sale.client.prenom} ${sale.client.nom}`)
        .text(sale.client.email);
      if (sale.client.adresse) doc.text(sale.client.adresse);
      if (sale.client.ville) doc.text(sale.client.ville);
    } else {
      doc.fontSize(10).text('Client comptoir');
    }
    doc.moveDown(1.5);

    // --- Tableau des articles ---
    const tableTop = doc.y;
    const col = { article: 50, qte: 300, prixU: 360, remise: 430, total: 490 };

    doc.fontSize(9).fillColor('#555');
    doc.text('Article', col.article, tableTop);
    doc.text('Qté', col.qte, tableTop);
    doc.text('Prix U.', col.prixU, tableTop);
    doc.text('Remise', col.remise, tableTop);
    doc.text('Total HT', col.total, tableTop);
    doc.moveTo(50, tableTop + 14).lineTo(545, tableTop + 14).strokeColor('#ccc').stroke();

    let y = tableTop + 20;
    doc.fillColor('#000').fontSize(9.5);
    for (const item of sale.items || []) {
      doc.text(item.product?.nom || `Produit #${item.product?.id}`, col.article, y, { width: 240 });
      doc.text(String(item.quantity), col.qte, y);
      doc.text(`${Number(item.priceHT).toLocaleString('fr-FR')} F`, col.prixU, y);
      doc.text(`${Number(item.remise).toLocaleString('fr-FR')} F`, col.remise, y);
      doc.text(`${Number(item.totalHT).toLocaleString('fr-FR')} F`, col.total, y);
      y += 18;
    }

    doc.moveTo(50, y + 4).lineTo(545, y + 4).strokeColor('#ccc').stroke();
    y += 16;

    // --- Totaux ---
    const totalsX = 400;
    doc.fontSize(10);
    doc.text('Total HT', totalsX, y);
    doc.text(`${Number(invoice.montantHT).toLocaleString('fr-FR')} F`, 490, y);
    y += 16;
    doc.text('TVA', totalsX, y);
    doc.text(`${Number(invoice.montantTVA).toLocaleString('fr-FR')} F`, 490, y);
    y += 16;
    doc.fontSize(12).text('Total TTC', totalsX, y, { continued: false });
    doc.text(`${Number(invoice.montantTTC).toLocaleString('fr-FR')} F`, 490, y);

    doc.moveDown(3);
    doc.fontSize(8).fillColor('#888').text(
      'Facture générée par BusinessHub.',
      50,
      770,
      { align: 'center', width: 495 },
    );

    doc.end();
  }
}
