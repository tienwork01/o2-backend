import {
  Body, Controller, Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppVersionService } from './app-version.service';
import { CheckAppVersionDto } from './dtos/check-app-version.dto';

@Controller('mobile-app-versions')
@ApiTags('Mobile App Version')
export class AppVersionController {
  constructor(
    private readonly appVersionService: AppVersionService,
  ) { }

  @Post()
  checkAppVersion(
  @Body() data: CheckAppVersionDto,
  ) {
    return this.appVersionService.checkAppVersion(1, data);
  }
}
