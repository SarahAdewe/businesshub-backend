import { Controller, Post, Body, Req, UseGuards, Get, Patch, Param, Delete } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateUserDto } from './dto/update-user.dto';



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
@Get()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
findAll(@Req() req) {

  return this.usersService.findAllByEntreprise(
    req.user.userId,
  );

}
@Patch(':id')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
updateEmployee(
  @Param('id') id: number,
  @Body() updateUserDto: UpdateUserDto,
) {

  return this.usersService.updateEmployee(
    id,
    updateUserDto,
  );

}
@Delete(':id')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
removeEmployee(
  @Param('id') id: number,
) {

  return this.usersService.removeEmployee(id);

}
}