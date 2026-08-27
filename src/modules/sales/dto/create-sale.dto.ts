import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsPositive,
  IsOptional,
  IsString,
  ValidateNested,
  IsNumber,
  Min,
} from 'class-validator';

export class CreateSaleItemDto {
  @IsInt()
  @IsPositive()
  productId: number;

  @IsInt()
  @IsPositive()
  quantity: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  remise?: number;
}

export class CreateSaleDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  clientId?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  items: CreateSaleItemDto[];

  @IsOptional()
  @IsString()
  notes?: string;
}