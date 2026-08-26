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

import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Clients')
@ApiBearerAuth()
@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  create(@Req() req, @Body() createClientDto: CreateClientDto) {
    return this.clientsService.create(createClientDto, req.user.userId);
  }

  @Get()
  findAll(@Req() req) {
    return this.clientsService.findAll(req.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: number, @Req() req) {
    return this.clientsService.findOne(+id, req.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: number,
    @Body() updateClientDto: UpdateClientDto,
    @Req() req,
  ) {
    return this.clientsService.update(+id, updateClientDto, req.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: number, @Req() req) {
    return this.clientsService.remove(+id, req.user.userId);
  }
}