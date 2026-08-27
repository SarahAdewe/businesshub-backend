import { IsOptional, IsString, IsEnum } from 'class-validator';
import { SaleStatus } from '../entities/sale.entity';

export class UpdateSaleDto {
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}