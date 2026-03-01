import { Module } from '@nestjs/common';
import { AutocompleteOptionModule } from '../autocomplete-options/autocomplete-option.module';
import { CategoriesModule } from '../categories/categories.module';
import { TiersRepository } from '../tiers/tiers.repository';
import { CustomersFollowController } from './customers-follow.controller';
import { CustomerFollowRepository } from './customers-follow.repository';
import { CustomersFollowService } from './customers-follow.service';

@Module({
  imports: [
    CategoriesModule,
    AutocompleteOptionModule,
  ],
  providers: [
    CustomersFollowService,
    CustomerFollowRepository,
    TiersRepository,
  ],
  controllers: [CustomersFollowController],
  exports: [CustomersFollowService, CustomerFollowRepository],
})
export class CustomersFollowModule { }
