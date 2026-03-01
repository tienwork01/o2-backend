import {
  AuthClaims, GetUser,
  Permissions,
} from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Permission } from '@n-constants';
import { ApiTags } from '@nestjs/swagger';
import { CustomersFollowService } from './customers-follow.service';
import { CheckCustomerFollowDto } from './dto/check-customer-follow.dto';
import { FilterCustomerFollowDto } from './dto/filter-customer-follow.dto';
import { UpdateCustomerFollowNoteDto } from './dto/update-customer-follow-note.dto';

@Controller('customers-follow')
@ApiTags('Customer Follow')
export class CustomersFollowController {
  constructor(
    private readonly customersFollowService: CustomersFollowService,
  ) { }

  @Get()
  @Permissions([Permission.GET_FOLLOWED_CUSTOMERS])
  @AuthClaims()
  async getFollowedCustomers(@GetUser() user: GetUserDto, @Query() filter: FilterCustomerFollowDto) {
    const platformId = user?.platformId;
    return this.customersFollowService.getFollowedCustomers(platformId, filter, user?.id);
  }

  @Get('all')
  @AuthClaims()
  @Permissions([Permission.GET_FOLLOWED_CUSTOMERS])
  async getAllFollowedCustomers(@GetUser() user: GetUserDto) {
    const platformId = user?.platformId;
    return this.customersFollowService.getAllFollowedCustomers(platformId, user?.id);
  }

  @Get('check')
  @AuthClaims()
  async checkFollowedCustomers(@GetUser() user: GetUserDto, @Query() filter: CheckCustomerFollowDto) {
    const platformId = user?.platformId;
    return this.customersFollowService.checkFollowedCustomers(platformId, filter, user?.id);
  }

  @Post('follow/:customerId')
  @Permissions([Permission.FOLLOW_CUSTOMER])
  @AuthClaims()
  async followCustomer(@Param('customerId', ParseIntPipe) customerId: number, @GetUser() user: GetUserDto) {
    const platformId = user?.platformId;

    return this.customersFollowService.followCustomer(platformId, customerId, user);
  }

  @Patch('note/:customerId')
  @AuthClaims()
  async updateCustomerFollowNote(@Param('customerId', ParseIntPipe) customerId: number, @GetUser() user: GetUserDto, @Body() data: UpdateCustomerFollowNoteDto) {
    const platformId = user?.platformId;
    return this.customersFollowService.updateCustomerFollowNote(platformId, customerId, user, data);
  }

  @Delete('unfollow/:customerId')
  @Permissions([Permission.FOLLOW_CUSTOMER])
  @AuthClaims()
  async unfollowCustomer(@Param('customerId', ParseIntPipe) customerId: number, @GetUser() user: GetUserDto) {
    const platformId = user?.platformId;
    return this.customersFollowService.unfollowCustomer(platformId, customerId, user);
  }
}
