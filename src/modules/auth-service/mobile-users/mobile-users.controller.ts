import { AuthMobileToken, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterMobileUsersDto } from './dto/filter-mobile-users.dto';
import { MobileUsersService } from './mobile-users.service';

@Controller('mobile-users')
@ApiTags('Mobile Customers')
export class MobileUsersController {
  constructor(
    private readonly mobileUsersService: MobileUsersService,
  ) { }

  @Get('nurses')
  @AuthMobileToken()
  public async getListNurses(
    @GetUser() user: GetUserDto,
    @Query() query: FilterMobileUsersDto,
  ) {
    return this.mobileUsersService.getListNurses(user, query);
  }

  @Get('doctors')
  @AuthMobileToken()
  public async getListDoctors(
    @GetUser() user: GetUserDto,
    @Query() query: FilterMobileUsersDto,
  ) {
    return this.mobileUsersService.getListDoctors(user, query);
  }
}
