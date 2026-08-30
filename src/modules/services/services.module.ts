import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ServicesService } from './services.service';
import { ServicesController } from './services.controller';
import { Service } from './entities/service.entity';
import { User } from '../auth/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Service, User])],
  providers: [ServicesService],
  controllers: [ServicesController],
  exports: [TypeOrmModule],
})
export class ServicesModule {}
