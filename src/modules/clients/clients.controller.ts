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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Clients')
@ApiBearerAuth()
@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  // Créer un client
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  create(@Req() req, @Body() createClientDto: CreateClientDto) {
    return this.clientsService.create(createClientDto, req.user.userId);
  }

  // Lister tous les clients
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findAll(@Req() req) {
    return this.clientsService.findAll(req.user.userId);
  }

  // Récupérer un client
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findOne(@Param('id') id: number, @Req() req) {
    return this.clientsService.findOne(+id, req.user.userId);
  }

  // Mettre à jour un client
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  update(
    @Param('id') id: number,
    @Body() updateClientDto: UpdateClientDto,
    @Req() req,
  ) {
    return this.clientsService.update(+id, updateClientDto, req.user.userId);
  }

  // Supprimer un client
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  remove(@Param('id') id: number, @Req() req) {
    return this.clientsService.remove(+id, req.user.userId);
  }
}
