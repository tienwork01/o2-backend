import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { makePaginationResponse } from '@n-utils';
import { CreateMessageParams } from './dto/create-message.dto';
import { CreatorInfo } from './dto/creator-info.dto';
import { MessagesRepository } from './messages.respository';
import { ComplaintsRepository } from '../complaints/complaints.repository';
import { FilterMessageParams } from './dto/filter-message.dto';

@Injectable()
export class MessagesService {
  constructor(
    private readonly messageRepository: MessagesRepository,
    private readonly complaintRepository: ComplaintsRepository,
  ) { }

  async createMessage(
    platformId: number,
    data: CreateMessageParams,
    creatorInfo: CreatorInfo,
  ) {
    const newDataMessage: Prisma.ComplaintServiceMessageUncheckedCreateInput = {
      platformId,
      complaintId: data.complaintId,
      senderId: creatorInfo.creatorId,
      senderName: creatorInfo.creatorName,
      senderAvatarUrl: creatorInfo.creatorAvatarUrl,
      senderTitleId: creatorInfo.creatorTitleIds[0],
      message: data.message,
    };
    const files: Prisma.ComplaintServiceMessageFileCreateManyMessageInput[] = [];

    data?.files?.forEach((file) => {
      files.push({
        platformId,
        url: file.url,
        type: file.type,
        metadata: {
          size: file.size,
          name: file.name,
        },
      });
    });

    const newMessage = await this.messageRepository.createMessage(
      newDataMessage,
      files,
    );

    return newMessage;
  }

  async findMessages(platformId: number, filter: FilterMessageParams) {
    const { page, pageSize } = filter;

    const data = await this.messageRepository.findAll(platformId, filter);

    const count = await this.messageRepository.count(platformId, filter);

    return makePaginationResponse(data.reverse(), page, pageSize, Number(count));
  }
}
