import { Controller, Post, Body, Req, UseGuards, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {

  constructor(
    private usersService: UsersService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  createEmployee(
    @Req() req,
    @Body() createUserDto: CreateUserDto,
  ) {
    return this.usersService.createEmployee(
      req.user.userId,
      createUserDto,
    );
  }


  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@Req() req) {
    return this.usersService.getProfile(req.user.userId);
  }

}