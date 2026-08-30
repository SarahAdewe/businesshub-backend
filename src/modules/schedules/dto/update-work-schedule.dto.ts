import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateWorkScheduleDto } from './create-work-schedule.dto';

export class UpdateWorkScheduleDto extends PartialType(
  OmitType(CreateWorkScheduleDto, ['employeId'] as const),
) {}
