import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';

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

}