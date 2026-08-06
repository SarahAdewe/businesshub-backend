import { Controller, Post, Body, Get , UseGuards , Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { EntreprisesService } from './entreprises.service';
import { CreateEntrepriseDto } from './dto/create-entreprise.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Entreprises')
@ApiBearerAuth()
@Controller('entreprises')
export class EntreprisesController {

  constructor(
    private entreprisesService: EntreprisesService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Req() req,
    @Body() createEntrepriseDto: CreateEntrepriseDto,
  ) {
    console.log(createEntrepriseDto);
    return this.entreprisesService.create(
      req.user.userId,
      createEntrepriseDto,
    );
  }
  @Roles('OWNER')
@Get('test-owner')
testOwner() {
  return {
    message: 'Accès réservé aux OWNER'
  };
}
}