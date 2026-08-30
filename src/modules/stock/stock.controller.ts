import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
  Param,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { StockService } from './stock.service';
import { CreateStockMovementDto } from './dto/create-stock-movement.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Stock')
@ApiBearerAuth()
@Controller('stock')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  // Lister tous les stocks de l'entreprise
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findAll(@Req() req) {
    return this.stockService.findAll(req.user.userId);
  }

  // Récupérer un stock (avec historique de mouvements)
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findOne(@Param('id') id: number, @Req() req) {
    return this.stockService.findOne(+id, req.user.userId);
  }

  // Lister l'historique des mouvements d'un stock
  @Get(':id/movements')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findMovements(@Param('id') id: number, @Req() req) {
    return this.stockService.findMovements(+id, req.user.userId);
  }

  // Enregistrer un mouvement de stock (entrée, sortie, ajustement)
  @Post('movements')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  createMovement(@Req() req, @Body() dto: CreateStockMovementDto) {
    return this.stockService.createMovement(dto, req.user.userId);
  }
}
