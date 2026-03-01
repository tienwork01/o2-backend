import { PrismaService } from '@n-database/prisma/prisma.service';
import { Module } from '@nestjs/common';
import { TiersController } from './tiers.controller';
import { TiersRepository } from './tiers.repository';
import { TiersService } from './tiers.service';

@Module({
  imports: [],
  providers: [PrismaService, TiersRepository, TiersService],
  controllers: [TiersController],
  exports: [TiersService],
})
export class TiersModule { }
