import {Controller,Post,Get,Patch,Delete,Body,Req,UseGuards,Param,} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';

import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UpdateProductDto } from './dto/update-product.dto';

@ApiTags('Products')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
  ) {}

  // Créer un produit
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('OWNER')
  create(
    @Req() req,
    @Body() createProductDto: CreateProductDto,
  ) {
    return this.productsService.create(
      createProductDto,
      req.user.userId,
    );
  }
  @Get()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
findAll(@Req() req) {
  return this.productsService.findAll(
    req.user.userId,
  );
}
@Get(':id')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
findOne(
  @Param('id') id: number,
  @Req() req,
) {
  return this.productsService.findOne(
    +id,
    req.user.userId,
  );
}
@Patch(':id')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
update(
  @Param('id') id: number,
  @Body() updateProductDto: UpdateProductDto,
  @Req() req,
) {
  return this.productsService.update(
    +id,
    updateProductDto,
    req.user.userId,
  );
}
@Delete(':id')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER')
remove(
  @Param('id') id: number,
  @Req() req,
) {
  return this.productsService.remove(
    +id,
    req.user.userId,
  );
}
}