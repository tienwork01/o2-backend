import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller, Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CallResultService } from './call-result.service';
import { CreateCallResultDto } from './dto/create-call-result.dto';
import { FilterCallResultDto } from './dto/filter-call-result.dto';
import { UpdateCallResultDto } from './dto/update-call-result.dto';

@ApiTags('Call Result')
@Controller('call-results')
export class CallResultController {
  constructor(private readonly callResultService: CallResultService) { }

  @Post()
  @Permissions([Permission.CREATE_CALL_RESULT])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() body: CreateCallResultDto,
  ) {
    return this.callResultService.create(user.platformId, body);
  }

  @Get()
  @Permissions([Permission.GET_CALL_RESULTS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterCallResultDto,
  ) {
    return this.callResultService.findAll(user.platformId, filter);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_CALL_RESULT])
  @AuthClaims()
  update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateCallResultDto,
  ) {
    return this.callResultService.update(user.platformId, id, data);
  }
}
