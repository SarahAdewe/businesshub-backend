import { Controller, Get, Req, Res, UseGuards, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiQuery } from '@nestjs/swagger';
import type { Response } from 'express';

import { ReportsService } from './reports.service';
import { streamExcel } from './exporters/excel.exporter';
import { streamPdf } from './exporters/pdf.exporter';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

type Format = 'json' | 'excel' | 'pdf';

@ApiTags('Reports')
@ApiBearerAuth()
@ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
@ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
@ApiQuery({ name: 'format', required: false, enum: ['json', 'excel', 'pdf'] })
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('ventes')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  async ventes(
    @Req() req,
    @Res() res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('format') format: Format = 'json',
  ) {
    const data = await this.reportsService.ventes(req.user.userId, { from, to });

    if (format === 'json') {
      return res.json(data);
    }

    const columns = [
      { header: 'Référence', key: 'reference', width: 100 },
      { header: 'Date', key: 'date', width: 100 },
      { header: 'Client', key: 'client', width: 120 },
      { header: 'Statut', key: 'statut', width: 90 },
      { header: 'Total HT', key: 'totalHT', width: 90 },
      { header: 'Total TVA', key: 'totalTVA', width: 90 },
      { header: 'Total TTC', key: 'totalTTC', width: 90 },
      { header: 'Vendeur', key: 'vendeur', width: 120 },
    ];
    const rows = data.lignes.map((l) => ({
      ...l,
      date: new Date(l.date).toLocaleString('fr-FR'),
    }));

    if (format === 'excel') {
      return streamExcel(res, 'rapport-ventes', 'Ventes', columns, rows, 'Rapport des ventes');
    }
    return streamPdf(res, 'rapport-ventes', 'Rapport des ventes', undefined, columns, rows);
  }

  @Get('rendez-vous')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  async rendezVous(
    @Req() req,
    @Res() res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('format') format: Format = 'json',
  ) {
    const data = await this.reportsService.rendezVous(req.user.userId, { from, to });

    if (format === 'json') {
      return res.json(data);
    }

    const columns = [
      { header: 'Date', key: 'date', width: 120 },
      { header: 'Client', key: 'client', width: 120 },
      { header: 'Prestation', key: 'service', width: 120 },
      { header: 'Employé', key: 'employe', width: 120 },
      { header: 'Statut', key: 'statut', width: 90 },
      { header: 'Durée (min)', key: 'dureeMinutes', width: 90 },
    ];
    const rows = data.lignes.map((l) => ({
      ...l,
      date: new Date(l.date).toLocaleString('fr-FR'),
    }));

    if (format === 'excel') {
      return streamExcel(
        res,
        'rapport-rendez-vous',
        'Rendez-vous',
        columns,
        rows,
        'Rapport des rendez-vous',
      );
    }
    return streamPdf(res, 'rapport-rendez-vous', 'Rapport des rendez-vous', undefined, columns, rows);
  }

  @Get('produits')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  async produits(@Req() req, @Res() res: Response, @Query('format') format: Format = 'json') {
    const data = await this.reportsService.produits(req.user.userId);

    if (format === 'json') {
      return res.json(data);
    }

    const columns = [
      { header: 'Produit', key: 'nom', width: 150 },
      { header: 'Catégorie', key: 'categorie', width: 120 },
      { header: 'Prix', key: 'prix', width: 90 },
      { header: 'Stock', key: 'quantiteStock', width: 80 },
      { header: 'Seuil alerte', key: 'seuilAlerte', width: 90 },
      { header: 'En rupture', key: 'enRupture', width: 90 },
    ];
    const rows = data.lignes.map((l) => ({ ...l, enRupture: l.enRupture ? 'Oui' : 'Non' }));

    if (format === 'excel') {
      return streamExcel(res, 'rapport-produits', 'Produits', columns, rows, 'État des produits');
    }
    return streamPdf(res, 'rapport-produits', 'État des produits', undefined, columns, rows);
  }

  @Get('revenus')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  async revenus(
    @Req() req,
    @Res() res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('format') format: Format = 'json',
  ) {
    const data = await this.reportsService.revenus(req.user.userId, { from, to });

    if (format === 'json') {
      return res.json(data);
    }

    const columns = [
      { header: 'Date', key: 'date', width: 150 },
      { header: 'Total du jour', key: 'total', width: 150 },
    ];

    if (format === 'excel') {
      return streamExcel(
        res,
        'rapport-revenus',
        'Revenus',
        columns,
        data.lignes,
        `Revenus (total période : ${data.totalPeriode})`,
      );
    }
    return streamPdf(
      res,
      'rapport-revenus',
      'Rapport des revenus',
      `Total période : ${data.totalPeriode}`,
      columns,
      data.lignes,
    );
  }
}
