import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EntreprisesController } from './entreprises.controller';
import { EntreprisesService } from './entreprises.service';
import { Entreprise } from './entities/entreprise.entity';
import { User } from '../auth/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Entreprise,
      User,
    ]),
  ],
  controllers: [EntreprisesController],
  providers: [EntreprisesService],
})
export class EntreprisesModule {}