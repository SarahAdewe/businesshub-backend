import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Req,
  Res,
  UseGuards,
  Param,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Invoices')
@ApiBearerAuth()
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  // Émettre une facture à partir d'une vente
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  create(@Req() req, @Body() dto: CreateInvoiceDto) {
    return this.invoicesService.create(dto, req.user.userId);
  }

  // Lister toutes les factures
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findAll(@Req() req) {
    return this.invoicesService.findAll(req.user.userId);
  }

  // Récupérer une facture
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findOne(@Param('id') id: number, @Req() req) {
    return this.invoicesService.findOne(+id, req.user.userId);
  }

  // Changer le statut d'une facture (ISSUED / PAID / CANCELLED)
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  update(@Param('id') id: number, @Body() dto: UpdateInvoiceDto, @Req() req) {
    return this.invoicesService.update(+id, dto, req.user.userId);
  }

  // Télécharger le PDF de la facture
  @Get(':id/pdf')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  downloadPdf(@Param('id') id: number, @Req() req, @Res() res: Response) {
    return this.invoicesService.streamPdf(+id, req.user.userId, res);
  }
}
