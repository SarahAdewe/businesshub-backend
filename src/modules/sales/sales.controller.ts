import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Sales')
@ApiBearerAuth()
@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  create(@Req() req, @Body() createSaleDto: CreateSaleDto) {
    return this.salesService.create(createSaleDto, req.user.userId);
  }

  @Get()
  findAll(@Req() req) {
    return this.salesService.findAll(req.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: number, @Req() req) {
    return this.salesService.findOne(+id, req.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: number,
    @Body() updateSaleDto: UpdateSaleDto,
    @Req() req,
  ) {
    return this.salesService.update(+id, updateSaleDto, req.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: number, @Req() req) {
    return this.salesService.remove(+id, req.user.userId);
  }
}