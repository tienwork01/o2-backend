import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { ClinicServiceServiceUsage, Prisma, ServiceUsage } from '@prisma/client';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { firstValueFrom } from 'rxjs';
import { ClientGrpc } from '@nestjs/microservices';
import { CreateServiceUsageDto } from './dto/create-service-usage.dto';
import { FilterServiceUsageParams } from './dto/filter-service-usage.dto';
import { ServiceUsageRepository } from './service-usage.repository';
import { ServiceWalletRepository } from '../service-wallets/service-wallet.repository';
import { UpdateServiceUsageCreatorDto } from './dto/update-service-usage-creator.dto';
import { UpdateCreatorServiceUsageRequest, UpdateCreatorServiceUsageResponse } from '../../../protos/gen/src/protos/report-services_pb';

@Injectable()
export class ServiceUsageService implements OnModuleInit {
  private reportGrpcClient;

  constructor(
    private readonly serviceUsageRepository: ServiceUsageRepository,
    private readonly serviceWalletRepository: ServiceWalletRepository,
    @Inject('REPORT_GRPC_SERVICE') protected readonly reportGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.reportGrpcClient = this.reportGrpc.getService('ReportServices');
  }

  async findAll(platformId: number, filter: FilterServiceUsageParams) {
    return this.serviceUsageRepository.findAll(
      platformId,
      filter,
    );
  }

  async create(data: CreateServiceUsageDto, platformId: number, userId: number, userName: string, userTitleId: number): Promise<ClinicServiceServiceUsage> {
    const newData = {
      ...data,
      platformId,
      createdById: userId,
      createdByName: userName,
      createdByTitleId: userTitleId,
    } as Prisma.ClinicServiceServiceUsageUncheckedCreateInput;

    const checkExisted = await this.serviceUsageRepository.getDoingServiceByVisitIdAndProductId(platformId, data.visitId, data.productId);

    if (checkExisted) throw new BaseException(Errors.CLINIC.SERVICE_USAGE_EXISTED);

    const service = await this.serviceWalletRepository.getById(platformId, data.productId);

    if (!service) throw new BaseException(Errors.CLINIC.SERVICE_WALLET_NOT_FOUND);
    if (service.availableQuantity < newData.quantity) throw new BaseException(Errors.CLINIC.SERVICE_USAGE_QUANTITY_INVALID);

    return this.serviceUsageRepository.create(newData);
  }

  async cancel(platformId: number, productId: number): Promise<ClinicServiceServiceUsage> {
    const isExisted = await this.serviceUsageRepository.getByProductIdAndStatus(platformId, productId, ServiceUsage.DOING);

    if (!isExisted) throw new BaseException(Errors.CLINIC.SERVICE_USAGE_STATUS_DOING_NOT_FOUND);

    return this.serviceUsageRepository.cancel(platformId, isExisted.id);
  }

  async complete(platformId: number, productId: number): Promise<ClinicServiceServiceUsage> {
    const isExisted = await this.serviceUsageRepository.getByProductIdAndStatus(platformId, productId, ServiceUsage.DOING);

    if (!isExisted) throw new BaseException(Errors.CLINIC.SERVICE_USAGE_STATUS_DOING_NOT_FOUND);

    const wallet = await this.serviceWalletRepository.findByProductIdAndAvailableQuantity(platformId, productId, isExisted.quantity);

    if (!wallet) {
      throw new BaseException(Errors.CLINIC.SERVICE_USAGE_QUANTITY_INVALID);
    }

    return this.serviceUsageRepository.complete(platformId, isExisted.id);
  }

  async updateCreator(platformId: number, id: number, data: UpdateServiceUsageCreatorDto) {
    const serviceUsage = await this.serviceUsageRepository.getById(platformId, id);

    if (!serviceUsage) {
      throw new BaseException(Errors.CLINIC.SERVICE_USAGE_NOT_FOUND);
    }

    if (serviceUsage.createdById !== data.creatorId) {
      const updateCreatorCustomerRequest = new UpdateCreatorServiceUsageRequest(
        {
          platformId,
          serviceUsageId: serviceUsage.id,
        },
      );

      const updateServiceUsageBody = await this.reportGrpcClient.updateCreatorServiceUsage(updateCreatorCustomerRequest);

      // eslint-disable-next-line no-new
      new UpdateCreatorServiceUsageResponse(
        await firstValueFrom(updateServiceUsageBody),
      );
    }

    return this.serviceUsageRepository.update(platformId, id, {
      createdById: data.creatorId,
      createdByName: data.creatorName,
      createdByTitleId: data.creatorTitleId,
      updatedAt: serviceUsage.updatedAt,
    });
  }
}
