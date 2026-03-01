import {
  Body, Controller, Get, Patch, Param, ParseIntPipe, Post, Query,
} from '@nestjs/common';
import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { ApiTags } from '@nestjs/swagger';
import { NotificationTemplateService } from './notification-template.service';
import { FilterNotificationTemplateDto } from './dto/filter-notification-template.dto';
import { FilterTemplateParamDto } from './dto/filter-template-param.dto';
import { CreateNotificationTemplateDto } from './dto/create-notification-template.dto';
import { UpdateNotificationTemplateDto } from './dto/update-notification-template.dto';

@Controller('notification-templates')
@ApiTags('Notification Templates')
export class NotificationTemplateController {
  constructor(private readonly notificationTemplateService: NotificationTemplateService) { }

  @Post()
  @Permissions([Permission.CREATE_NOTIFICATION_TEMPLATE])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateNotificationTemplateDto,
  ) {
    const { platformId, id: creatorId, name: creatorName } = user;
    return this.notificationTemplateService.createTemplate(
      platformId,
      creatorId,
      creatorName,
      data,
    );
  }

  @Get()
  @Permissions([Permission.GET_NOTIFICATION_TEMPLATES])
  @AuthClaims()
  findAll(@GetUser() user: GetUserDto, @Query() filter: FilterNotificationTemplateDto) {
    const { platformId } = user;
    return this.notificationTemplateService.getListTemplates(platformId, filter);
  }

  @Get('params')
  @Permissions([Permission.GET_NOTIFICATION_TEMPLATE_PARAMS])
  @AuthClaims()
  getParamSuggestions(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterTemplateParamDto,
  ) {
    const { platformId } = user;
    return this.notificationTemplateService.getParamSuggestions(platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_NOTIFICATION_TEMPLATE])
  @AuthClaims()
  findOne(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number) {
    const { platformId } = user;
    return this.notificationTemplateService.getTemplate(platformId, id);
  }

  @Get(':id/params')
  @Permissions([Permission.GET_NOTIFICATION_TEMPLATE_PARAMS])
  @AuthClaims()
  getTemplateParams(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Query() filter: FilterTemplateParamDto,
  ) {
    const { platformId } = user;
    return this.notificationTemplateService.getTemplateParams(platformId, { ...filter, templateId: id });
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_NOTIFICATION_TEMPLATE])
  @AuthClaims()
  update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateNotificationTemplateDto,
  ) {
    const { platformId } = user;
    return this.notificationTemplateService.updateTemplate(platformId, id, data);
  }
}
