import { AuthMobileToken } from '@n-decorators';
import {
  Controller, Get,
  Query,
  Req
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterCateDto } from '../categories/dto';
import { MobileCategoriesService } from './mobile-categories.service';

@Controller('mobile-categories')
@ApiTags('Mobile Category')
export class MobileCategoriesController {
  constructor(
    private readonly mobileCategoriesService: MobileCategoriesService,
  ) { }

  @Get()
  @AuthMobileToken()
  getCategories(
    @Req() request,
    @Query() filter?: FilterCateDto,
  ) {
    const platformId = request?.user?.platformId;
    return this.mobileCategoriesService.getCategories(platformId, filter);
  }
}
