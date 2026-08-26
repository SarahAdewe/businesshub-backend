import { IsIn } from 'class-validator';

export class UpdateOrderDto {
  @IsIn(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
  statut: string;
}