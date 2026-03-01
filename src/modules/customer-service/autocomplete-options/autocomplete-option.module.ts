import { Module } from '@nestjs/common';
import { AutocompleteOptionController } from './autocomplete-option.controller';
import { AutocompleteOptionRepository } from './autocomplete-option.repository';
import { AutocompleteOptionService } from './autocomplete-option.service';

@Module({
  imports: [],
  controllers: [AutocompleteOptionController],
  providers: [AutocompleteOptionRepository, AutocompleteOptionService],
  exports: [AutocompleteOptionRepository],
})
export class AutocompleteOptionModule { }
