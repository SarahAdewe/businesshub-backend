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

import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // Création manuelle (notification système ponctuelle) — réservée à OWNER
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  create(@Req() req, @Body() dto: CreateNotificationDto) {
    return this.notificationsService.create(dto, req.user.userId);
  }

  // Liste des notifications de l'utilisateur connecté
  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(@Req() req, @Query('unreadOnly') unreadOnly?: string) {
    return this.notificationsService.findAllForUser(req.user.userId, unreadOnly === 'true');
  }

  // Compteur de notifications non lues (pour badge)
  @Get('unread-count')
  @UseGuards(JwtAuthGuard)
  countUnread(@Req() req) {
    return this.notificationsService.countUnread(req.user.userId);
  }

  @Patch(':id/read')
  @UseGuards(JwtAuthGuard)
  markAsRead(@Param('id') id: number, @Req() req) {
    return this.notificationsService.markAsRead(+id, req.user.userId);
  }

  @Patch('read-all')
  @UseGuards(JwtAuthGuard)
  markAllAsRead(@Req() req) {
    return this.notificationsService.markAllAsRead(req.user.userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: number, @Req() req) {
    return this.notificationsService.remove(+id, req.user.userId);
  }
}
