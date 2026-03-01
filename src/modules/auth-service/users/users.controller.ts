import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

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
  Req,
} from '@nestjs/common';
import {
  CreateUserDto,
  FilterUserDto,
  SearchUserDto,
  UpdateUserDto,
} from './dto';
import { RequestOtpDto } from './dto/request-otp.dto';
import { UpdatePasswordUserDto } from './dto/update-password-user.dto';
import { UserEntity } from './entities/user.entity';
import { UsersService } from './users.service';

@Controller('users')
@ApiTags('User')
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Post()
  @Permissions([Permission.CREATE_USER])
  @AuthClaims()
  @ApiCreatedResponse({ type: UserEntity })
  create(@Body() createUserDto: CreateUserDto, @Req() request) {
    return this.usersService.createUser(createUserDto, request.user.platformId);
  }

  @Get()
  @Permissions([Permission.GET_USERS])
  @AuthClaims()
  @ApiOkResponse({ type: UserEntity, isArray: true })
  findAll(
  @Req() request: Request,
    @Query() { page, pageSize }: PaginationParamsDto,
    @Query() filter?: FilterUserDto,
    @Query() search?: SearchUserDto,
  ) {
    const user: any = request?.user;

    return this.usersService.getListUser(
      page,
      pageSize,
      filter,
      search,
      user?.platformId,
    );
  }

  @Get('export')
  @Permissions([Permission.EXPORT_USERS])
  @AuthClaims()
  @ApiOkResponse({ type: UserEntity, isArray: true })
  findAllNotPagination(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterUserDto,
    @Query() search?: SearchUserDto,
  ) {
    return this.usersService.getListUserNotPagination(
      filter,
      search,
      user.platformId,
    );
  }

  @Get('exact-name')
  @Permissions([Permission.GET_USER])
  @AuthClaims()
  @ApiOkResponse({ type: UserEntity })
  findExactByName(
  @Req() request: Request,
    @Query() name?: SearchUserDto,
  ) {
    const user: any = request?.user;

    return this.usersService.getUserByName(user.platformId, name.search);
  }

  @Patch('me/password')
  @AuthClaims()
  @ApiOkResponse({ type: UserEntity })
  updatePassword(
  @GetUser() user: GetUserDto,
    @Body() updatePasswordUserDto: UpdatePasswordUserDto,
  ) {
    return this.usersService.updatePasswordUser(user.id, updatePasswordUserDto, user.platformId);
  }

  @Get(':id')
  @Permissions([Permission.GET_USER])
  @AuthClaims()
  @ApiOkResponse({ type: UserEntity })
  findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.getUserById(user.platformId, id);
  }

  @Permissions([Permission.UPDATE_USER])
  @AuthClaims()
  @Patch(':id')
  @ApiOkResponse({ type: UserEntity })
  update(
  @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
    @GetUser() user: GetUserDto,
  ) {
    return this.usersService.updateUserById(
      id,
      updateUserDto,
      user.platformId,
    );
  }

  @Delete(':id')
  @Permissions([Permission.DELETE_USER])
  @AuthClaims()
  @ApiOkResponse({ type: UserEntity })
  remove(@Param('id', ParseIntPipe) id: number, @GetUser() user: GetUserDto) {
    return this.usersService.deleteUserById(id, user.platformId);
  }

  @Post('otp')
  @AuthClaims()
  requestOtp(@Body() requestOtpDto: RequestOtpDto, @GetUser() user: GetUserDto) {
    return this.usersService.requestOtp(user.platformId, user.id, requestOtpDto);
  }
}
