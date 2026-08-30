import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Req,
  UseGuards,
  Param,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Appointments')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  // Prendre un rendez-vous
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  create(@Req() req, @Body() dto: CreateAppointmentDto) {
    return this.appointmentsService.create(dto, req.user.userId);
  }

  // Lister les rendez-vous (le calendrier) — filtrable par plage de dates
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findAll(@Req() req, @Query('from') from?: string, @Query('to') to?: string) {
    return this.appointmentsService.findAll(req.user.userId, from, to);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findOne(@Param('id') id: number, @Req() req) {
    return this.appointmentsService.findOne(+id, req.user.userId);
  }

  // Modifier / reprogrammer un rendez-vous
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  update(@Param('id') id: number, @Body() dto: UpdateAppointmentDto, @Req() req) {
    return this.appointmentsService.update(+id, dto, req.user.userId);
  }

  @Patch(':id/confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  confirm(@Param('id') id: number, @Req() req) {
    return this.appointmentsService.confirm(+id, req.user.userId);
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  cancel(@Param('id') id: number, @Req() req) {
    return this.appointmentsService.cancel(+id, req.user.userId);
  }

  @Patch(':id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  complete(@Param('id') id: number, @Req() req) {
    return this.appointmentsService.complete(+id, req.user.userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  remove(@Param('id') id: number, @Req() req) {
    return this.appointmentsService.remove(+id, req.user.userId);
  }
}
