import { Injectable } from '@nestjs/common';
import { makePaginationResponse } from '@n-utils';
import { AutocompleteOptionRepository } from './autocomplete-option.repository';
import { FilterAutocompleteOptionParams } from './dto/filter-autocomplete-option.dto';

@Injectable()
export class AutocompleteOptionService {
  constructor(private readonly autocompleteOptionRepository: AutocompleteOptionRepository) { }

  async findAll(platformId: number, filter: FilterAutocompleteOptionParams) {
    const { page, pageSize } = filter;
    const data = await this.autocompleteOptionRepository.findAll(
      platformId,
      filter,
    );

    const count = await this.autocompleteOptionRepository.count(
      platformId,
      filter,
    );
    return makePaginationResponse(data, page, pageSize, Number(count));
  }
}
