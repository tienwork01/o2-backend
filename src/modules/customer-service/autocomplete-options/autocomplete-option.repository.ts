import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { OptionType } from '@prisma/client';
import { FilterAutocompleteOptionParams } from './dto/filter-autocomplete-option.dto';

@Injectable()
export class AutocompleteOptionRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async findOne(platformId: number, id: number, type: OptionType) {
    return this.prismaService.customerServiceAutocompleteOption.findFirst({
      where: { id, platformId, type },
    });
  }

  async findAll(platformId: number, filter: FilterAutocompleteOptionParams) {
    const {
      page, pageSize, search, type,
    } = filter;
    return this.prismaService.customerServiceAutocompleteOption.findMany({
      where: {
        platformId,
        type,
        ...(search && {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        }),
      },
      orderBy: {
        index: {
          sort: 'asc',
          nulls: 'last',
        },
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterAutocompleteOptionParams) {
    const { search, type } = filter;
    return this.prismaService.customerServiceAutocompleteOption.count({
      where: {
        platformId,
        type,
        ...(search && {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        }),
      },
    });
  }
}
