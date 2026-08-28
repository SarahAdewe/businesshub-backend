import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CreateDeliveryDto } from './dto/create-delivery.dto';
import { UpdateDeliveryDto } from './dto/update-delivery.dto';
import { DeliveriesService } from './deliveries.service';

@ApiTags('Deliveries')
@ApiBearerAuth()
@Controller('deliveries')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Post()
  @Roles('OWNER')
  create(@Req() req, @Body() dto: CreateDeliveryDto) {
    return this.deliveriesService.create(dto, req.user.userId);
  }

  @Get()
  @Roles('OWNER', 'EMPLOYEE')
  findAll(@Req() req) {
    return this.deliveriesService.findAll(req.user.userId);
  }

  @Get(':id')
  @Roles('OWNER', 'EMPLOYEE')
  findOne(@Param('id') id: string, @Req() req) {
    return this.deliveriesService.findOne(+id, req.user.userId);
  }

  @Patch(':id')
  @Roles('OWNER', 'EMPLOYEE')
  update(@Param('id') id: string, @Req() req, @Body() dto: UpdateDeliveryDto) {
    return this.deliveriesService.update(+id, dto, req.user.userId);
  }

  @Delete(':id')
  @Roles('OWNER')
  remove(@Param('id') id: string, @Req() req) {
    return this.deliveriesService.remove(+id, req.user.userId);
  }
}
