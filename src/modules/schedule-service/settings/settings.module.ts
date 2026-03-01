import { forwardRef, Module } from '@nestjs/common';
import { SettingsController } from './settings.controller';
import { SettingsRepository } from './settings.repository';
import { SettingsService } from './settings.service';
// eslint-disable-next-line import/no-cycle
import { ProductServiceSettingsModule } from '../product-service-settings/product-service-settings.module';

@Module({
  imports: [
    forwardRef(() => ProductServiceSettingsModule),
  ],
  providers: [SettingsService, SettingsRepository],
  controllers: [SettingsController],
  exports: [SettingsRepository],
})
export class SettingsModule {}
