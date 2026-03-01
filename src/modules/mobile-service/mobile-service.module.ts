import { Module } from '@nestjs/common';
import { BannerModule } from './banner/banner.module';
import { AppVersionModule } from './app-versions/app-version.module';
import { BranchModule } from './branch/branch.module';

@Module({
  imports: [
    BannerModule,
    AppVersionModule,
    BranchModule,
  ],
  providers: [],
  controllers: [],
  exports: [],
})
export class MobileServiceModule { }
