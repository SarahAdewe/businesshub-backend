import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateProductDto {
  @IsString()
  nom: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Min(0)
  prix: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;															
  
  @IsOptional()
  @IsNumber()
  categoryId?: number;
}