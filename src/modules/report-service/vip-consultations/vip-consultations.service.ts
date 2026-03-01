import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { ClientGrpc } from '@nestjs/microservices';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { firstValueFrom } from 'rxjs';
import { VipConsultationRepository } from './vip-consultations.repository';
import { CreateVipConsultationDto } from './dtos/create-vip-consultations.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterVipConsultationParams } from './dtos/filter-vip-consultations.dto';
import { UpdateVipConsultationParams } from './dtos/update-vip-consultations.dto';

@Injectable()
export class VipConsultationService implements OnModuleInit {
  private customerClient;

  private productClient;

  constructor(
    private readonly vipConsultationRepository: VipConsultationRepository,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
  }

  async create(platformId: number, data: CreateVipConsultationDto, creatorInfo: CreatorInfo) {
    if (!creatorInfo.creatorTitleIds) {
      throw new BaseException(Errors.CONSULTING_VIP.CREATOR_ERROR);
    }

    const isVipConsultationExists = await this.vipConsultationRepository.checkVipConsultationExistence(
      platformId,
      data.customerId,
      creatorInfo.creatorId,
      data.typeCode,
    );
    if (isVipConsultationExists) {
      throw new BaseException(Errors.CONSULTING_VIP.VIP_CONSULTING_EXISTED);
    }

    // check customer
    const findCustomerByIdBody = new FindCustomerByIdRequest(
      {
        platformId,
        customerId: data.customerId,
      },
    );
    const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);
    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(findCustomerById),
    );
    if (!customer) {
      throw new BaseException(Errors.CONSULTING_VIP.CUSTOMER_NOT_FOUND);
    }

    return this.vipConsultationRepository.create({
      data: {
        platformId,
        creatorId: creatorInfo.creatorId,
        creatorName: creatorInfo.creatorName,
        customerId: data.customerId,
        customerName: customer.name,
        customerPhone: customer.phone,
        serviceTypeCode: data.typeCode,
        creatorTitleId: creatorInfo.creatorTitleIds[0],
      },
    });
  }

  async getList(platformId: number, page: number, pageSize: number, filter: FilterVipConsultationParams) {
    if ((filter.sortBy && filter.sortBy !== 'createdAt') || (!filter.sortBy && filter.sortDirection)) {
      throw new BaseException(Errors.INVALID_INPUT);
    }

    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const count = await this.vipConsultationRepository.count(platformId, filter);
    const listConsultingVip = await this.vipConsultationRepository.getList(platformId, offset, limit, filter);

    return {
      page,
      pageSize: limit,
      totalPage: Math.ceil(count / limit),
      count,
      items: listConsultingVip,
    };
  }

  async update(id: number, platformId: number, data: UpdateVipConsultationParams, creatorInfo: CreatorInfo) {
    const consultingVip = await this.vipConsultationRepository.getById(platformId, id);

    if (!consultingVip) {
      throw new BaseException(Errors.CONSULTING_VIP.CONSULTING_VIP_NOT_FOUND);
    }

    const isVipConsultationExists = await this.vipConsultationRepository.checkVipConsultationExistence(
      platformId,
      consultingVip.customerId,
      creatorInfo.creatorId,
      data.typeCode,
    );
    if (isVipConsultationExists) {
      throw new BaseException(Errors.CONSULTING_VIP.VIP_CONSULTING_EXISTED);
    }

    if (consultingVip.creatorId !== creatorInfo.creatorId) {
      throw new BaseException(Errors.CONSULTING_VIP.INVALID_CONSULTING_VIP);
    }

    return this.vipConsultationRepository.update(id, platformId, {
      serviceTypeCode: data.typeCode,
    });
  }

  async delete(id: number, platformId: number, creatorInfo: CreatorInfo) {
    const consultingVip = await this.vipConsultationRepository.getById(platformId, id);

    if (!consultingVip) {
      throw new BaseException(Errors.CONSULTING_VIP.CONSULTING_VIP_NOT_FOUND);
    }

    if (consultingVip.creatorId !== creatorInfo.creatorId) {
      throw new BaseException(Errors.CONSULTING_VIP.INVALID_CONSULTING_VIP);
    }

    return this.vipConsultationRepository.delete(id, platformId);
  }
}
