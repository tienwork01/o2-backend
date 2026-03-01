import {
  Body, Controller, Get, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  AuthClaims, GetUser, Permissions,
} from '@n-decorators';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { CreatorInfo } from './dto/creator-info.dto';
import { FilterMessageDto } from './dto/filter-message.dto';

@Controller('complaint-messages')
@ApiTags('Complaint Messages')
export class MessagesController {
  constructor(
    private readonly messageService: MessagesService,
  ) { }

  @Post()
  @Permissions([Permission.CREATE_MESSAGE])
  @AuthClaims()
  async createMessage(
  @Body() data: CreateMessageDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    const creatorInfo: CreatorInfo = {
      creatorPhone: user.phone,
      creatorId: user.id,
      creatorName: user.name,
      creatorAvatarUrl: user.avatarUrl,
      creatorTitleIds: user.titleIds,
    };
    return this.messageService.createMessage(platformId, data, creatorInfo);
  }

  @Get()
  @Permissions([Permission.GET_MESSAGE])
  @AuthClaims()
  async findMessages(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterMessageDto,
  ) {
    const { complaintIds } = filter;
    const platformId = user?.platformId;

    return this.messageService.findMessages(platformId, { ...filter, complaintId: complaintIds[0] });
  }
}
