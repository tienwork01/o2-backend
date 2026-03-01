import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { FieldService } from './field.service';
import { FilterFieldDto } from './dto/filter-field.dto';

@Controller('fields')
@ApiTags('Fields')
export class FieldController {
  constructor(private readonly fieldService: FieldService) { }

  @Get()
  @Permissions([Permission.GET_FORM])
  @AuthClaims()
  find(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterFieldDto,
  ) {
    const { platformId } = user;
    return this.fieldService.findByLabel(platformId, filter.label);
  }
}
