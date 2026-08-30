import { IsEnum } from 'class-validator';
import { InvoiceStatus } from '../entities/invoice.entity';

export class UpdateInvoiceDto {
  @IsEnum(InvoiceStatus)
  status: InvoiceStatus;
}
