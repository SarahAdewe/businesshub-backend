import { Controller,Post, Body, Req, UseGuards, Get } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { UsersService } from './users.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';


@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {

  constructor(
    private readonly usersService: UsersService,
  ) {}


  // Création d'un employé par un OWNER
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

}