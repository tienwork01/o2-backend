import { Module } from '@nestjs/common';
import { AppVersionController } from './app-version.controller';
import { AppVersionRepository } from './app-version.repository';
import { AppVersionService } from './app-version.service';

@Module({
  imports: [],
  providers: [AppVersionService, AppVersionRepository,
  ],
  controllers: [AppVersionController],
  exports: [AppVersionService, AppVersionRepository],
})
export class AppVersionModule { }
