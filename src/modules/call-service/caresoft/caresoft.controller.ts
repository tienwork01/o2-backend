import { AuthClaims, GetUser } from '@n-decorators';
import {
  Controller, Get, Param,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GetUserDto } from '@n-dtos';
import { CaresoftService } from './caresoft.service';

@ApiTags('Caresoft')
@Controller('caresoft')
export class CaresoftController {
  constructor(private readonly caresoftService: CaresoftService) { }

  @Get('/token/:ipPhone')
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Param('ipPhone') ipPhone: string,
  ) {
    return this.caresoftService.loginToVoiceApi(ipPhone);
  }
}
