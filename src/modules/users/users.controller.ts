import {
  Controller,
  Post,
  Body,
  Req,
  UseGuards,
  Get,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { UsersService } from './users.service';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  // Création d'un employé
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  createEmployee(
    @Req() req,
    @Body() createEmployeeDto: CreateEmployeeDto,
  ) {
    return this.usersService.createEmployee(
      createEmployeeDto,
      req.user.userId,
    );
  }

  // Profil de l'utilisateur connecté
  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@Req() req) {
    return this.usersService.getProfile(
      req.user.userId,
    );
  }

  // Liste des utilisateurs de l'entreprise
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findAll(@Req() req) {
    return this.usersService.findAllByEntreprise(
      req.user.userId,
    );
  }

  // Détails d'un utilisateur
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  findOne(
    @Param('id') id: number,
  ) {
    return this.usersService.findOne(+id);
  }

  // Modifier un employé
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  updateEmployee(
    @Param('id') id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.updateEmployee(
      +id,
      updateUserDto,
    );
  }

  // Modifier son propre profil
  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @Req() req,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(
      req.user.userId,
      updateProfileDto,
    );
  }

  // Activer un utilisateur
  @Patch(':id/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  activateUser(
    @Param('id') id: number,
  ) {
    return this.usersService.activateUser(+id);
  }

  // Désactiver un utilisateur
  @Patch(':id/deactivate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  deactivateUser(
    @Param('id') id: number,
  ) {
    return this.usersService.deactivateUser(+id);
  }

  // Modifier le rôle d'un utilisateur
  @Patch(':id/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  updateRole(
    @Param('id') id: number,
    @Body() updateRoleDto: UpdateRoleDto,
  ) {
    return this.usersService.updateRole(
      +id,
      updateRoleDto.role,
    );
  }

  // Supprimer un employé
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  removeEmployee(
    @Param('id') id: number,
  ) {
    return this.usersService.removeEmployee(+id);
  }
}