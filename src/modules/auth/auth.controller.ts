import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './guards/jwt.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Authentification')
@Controller('auth')
export class AuthController {

  constructor(
    private authService: AuthService,
  ) {}


  @Get()
  getAuth() {
    return {
      message: 'Module Auth BusinessHub opérationnel'
    };
  }

  @Post('register')
  @ApiOperation({ summary: 'Créer un compte utilisateur' })
  register(
    @Body() registerDto: RegisterDto,
  ) {
    return this.authService.register(registerDto);
  }

  @Post('login')
@ApiOperation({ summary: 'Connexion utilisateur' })
login(@Body() loginDto: LoginDto) {
  return this.authService.login(loginDto);
}

@Get('profile')
@UseGuards(JwtAuthGuard)
getProfile() {
  return {
    message: 'Profil utilisateur protégé',
  };
}

}