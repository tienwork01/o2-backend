import { Module, forwardRef } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { ProductServiceSettingsController } from './product-service-settings.controller';
import { ProductServiceSettingsRepository } from './product-service-settings.repository';
import { ProductServiceSettingsService } from './product-service-settings.service';
// eslint-disable-next-line import/no-cycle
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    CategoriesModule,
    forwardRef(() => SettingsModule)],
  providers: [ProductServiceSettingsService, ProductServiceSettingsRepository],
  exports: [ProductServiceSettingsRepository],
  controllers: [ProductServiceSettingsController],
})
export class ProductServiceSettingsModule {}
