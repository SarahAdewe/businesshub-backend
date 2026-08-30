import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { NotificationType } from '../entities/notification.entity';

export class CreateNotificationDto {
  @IsEnum(NotificationType)
  type: NotificationType;

  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsInt()
  destinataireId: number;

  @IsOptional()
  @IsString()
  scheduledFor?: string;
}
