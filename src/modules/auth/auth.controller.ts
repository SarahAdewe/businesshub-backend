import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Authentification')
@Controller('auth')
export class AuthController {

  @Get()
  @ApiOperation({ summary: 'Vérifier le module Auth' })
  getAuth() {
    return {
      message: 'Module Auth BusinessHub opérationnel'
    };
  }

}