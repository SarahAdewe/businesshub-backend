import { IsEnum, IsInt, IsOptional, IsPositive, IsString } from 'class-validator';
import { MovementType } from '../entities/stock-movement.entity';

export class CreateStockMovementDto {
  @IsInt()
  @IsPositive()
  productId: number;

  @IsEnum(MovementType)
  type: MovementType;

  @IsInt()
  @IsPositive()
  quantity: number;

  @IsOptional()
  @IsString()
  reason?: string;
}