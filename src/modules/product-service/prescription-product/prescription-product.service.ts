/* eslint-disable no-restricted-syntax */
import { Injectable } from '@nestjs/common';

import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { PrescriptionProductRepository } from './prescription-product.repository';
import { CreatePrescriptionProductDto } from './dtos/create-prescription-product.dto';
import { FilterPrescriptionProductDto } from './dtos/filter-prescription-product.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { PrescriptionProductHistoriesRepository } from './prescription-product-histories.repository';
import { UpdatePrescriptionProductDto } from './dtos/update-prescription-product.dto';

@Injectable()
export class PrescriptionProductService {
  constructor(
    private readonly prescriptionProductRepository: PrescriptionProductRepository,
    private readonly prescriptionProductHistoriesRepository: PrescriptionProductHistoriesRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly prismaService: PrismaService,
  ) { }

  async createPrescriptionProduct(platformId: number, data: CreatePrescriptionProductDto) {
    const prescriptionProductExists = await this.prescriptionProductRepository.findOneByBranchIdAndProductId(data.branchId, data.productId);
    if (prescriptionProductExists) {
      return prescriptionProductExists;
    }

    return this.prescriptionProductRepository.create({
      platformId,
      creatorType: 'SYSTEM',
      branch: {
        connect: {
          id: data.branchId,
        },
      },
      product: {
        connect: {
          id: data.productId,
        },
      },
    });
  }

  async findAllPrescriptionProduct(platformId: number, filter: FilterPrescriptionProductDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.prescriptionProductRepository.findAll(platformId, filter);

    const [{ count }, { count: active }, { count: inactive }] = await Promise.all([
      this.prescriptionProductRepository.count(platformId, filter),
      this.prescriptionProductRepository.count(platformId, { ...filter, isActive: true }),
      this.prescriptionProductRepository.count(platformId, { ...filter, isActive: false }),
    ]);

    const result = makePaginationResponse(data, page, pageSize, Number(count));
    return {
      ...result,
      overview: {
        active: Number(active),
        inactive: Number(inactive),
      },
    };
  }

  async updatePrescriptionProduct(platformId: number, id: number, creatorInfo: CreatorInfo, data: UpdatePrescriptionProductDto) {
    const prescriptionProductExists = await this.prescriptionProductRepository.findOneById(id, platformId);
    if (!prescriptionProductExists) {
      throw new BaseException(Errors.PRODUCT.PRESCRIPTION_PRODUCT_NOT_FOUND);
    }

    const messageLog = data.isActive ? 'Bật trạng thái hoạt động' : 'Tắt trạng thái hoạt động';

    const result = await this.txHost.withTransaction(async () => {
      const prescriptionProduct = await this.prescriptionProductRepository.update(id, {
        isActive: data.isActive,
        creatorType: 'STAFF',
        creatorId: creatorInfo.creatorId,
        creatorName: creatorInfo.creatorName,
        creatorTitle: {
          connect: {
            id: creatorInfo.creatorTitleIds[0],
          },
        },
      });

      await this.prescriptionProductHistoriesRepository.create({
        prescriptionProduct: {
          connect: {
            id,
          },
        },
        message: messageLog,
        creatorType: 'STAFF',
        creatorId: creatorInfo.creatorId,
        creatorName: creatorInfo.creatorName,
        creatorTitleId: creatorInfo.creatorTitleIds[0],
      });

      return prescriptionProduct;
    });

    return result;
  }

  async findAllPrescriptionProductHistories(prescriptionProductId: number) {
    return this.prescriptionProductHistoriesRepository.findAll(prescriptionProductId);
  }

  async updateStatusPrescriptionProduct(productId: number, isActive: boolean) {
    const messageLog = isActive ? 'Bật trạng thái hoạt động' : 'Tắt trạng thái hoạt động';

    const result = await this.txHost.withTransaction(async () => {
      await this.txHost.tx.productServicePrescriptionProduct.updateMany({
        where: { productId },
        data: {
          isActive,
          creatorType: 'SYSTEM',
          creatorId: null,
          creatorName: null,
          creatorTitleId: null,
        },
      });

      const prescriptionProducts = await this.txHost.tx.productServicePrescriptionProduct.findMany({
        where: {
          productId,
          OR: [
            { isActive: true },
            { isActive: false },
          ],
        },
        select: { id: true },
      });

      for (const prescriptionProduct of prescriptionProducts) {
        await this.txHost.tx.productServicePrescriptionProductHistory.create({
          data: {
            prescriptionProductId: prescriptionProduct.id,
            message: messageLog,
            creatorType: 'SYSTEM',
            creatorId: null,
            creatorName: null,
            creatorTitleId: null,
          },
        });
      }

      return prescriptionProducts;
    });

    return result;
  }

  async findAllByProductIdsAndBranchId(platformId: number, branchId: number, productIds: number[]) {
    return this.prescriptionProductRepository.findAllByProductIdsAndBranchId(platformId, branchId, productIds);
  }
}
