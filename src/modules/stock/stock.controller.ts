import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Req,
  UseGuards,
  ParseIntPipe,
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
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Post('movement')
  createMovement(
    @Req() req,
    @Body() createDto: CreateStockMovementDto,
  ) {
    return this.stockService.createMovement(createDto, req.user.userId);
  }

  @Get('product/:productId')
  getStockByProduct(
    @Param('productId', ParseIntPipe) productId: number,
    @Req() req,
  ) {
    return this.stockService.getStockByProduct(productId, req.user.userId);
  }

  @Get()
  getAllStocks(@Req() req) {
    return this.stockService.getAllStocks(req.user.userId);
  }

  @Get(':stockId/movements')
  getMovements(
    @Param('stockId', ParseIntPipe) stockId: number,
    @Req() req,
  ) {
    return this.stockService.getMovements(stockId, req.user.userId);
  }

  @Get('alerts')
  getAlertStocks(@Req() req) {
    return this.stockService.getAlertStocks(req.user.userId);
  }
}