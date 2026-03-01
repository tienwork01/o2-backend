import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import moment from 'moment-timezone';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { FilterServiceWalletDto } from './dto/filter-service-wallet.dto';
import { UpdateDoctorNotesDto, UpdateServiceWalletDto } from './dto/update-service-wallet.dto';

@Injectable()
export class ServiceWalletRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findSingle(platformId: number, filter: FilterServiceWalletDto) {
    const { customerId, isAvailable } = filter;
    return this.prismaService.clinicServiceServiceWallet.findMany({
      where: {
        platformId,
        customerId,
        comboId: null,
        availableQuantity: {
          gt: 0,
        },
        productId: {
          in: filter.productIds,
        },
        isDeleted: filter.isDeleted,
        ...(
          !!isAvailable && {
            OR: [
              {
                isUsable: true,
              },
              {
                createdAt: {
                  gte: moment.tz('Asia/Bangkok').clone().startOf('day').toDate(),
                  lte: moment.tz('Asia/Bangkok').clone().endOf('day').toDate(),
                },
              },
            ],
          }
        ),
      },
      orderBy: {
        createdAt: 'desc',
      },

    });
  }

  async findCombo(platformId: number, filter: FilterServiceWalletDto) {
    const {
      customerId, orderId, comboIds, isAvailable,
    } = filter;
    const services = await this.prismaService.clinicServiceServiceWallet.findMany({
      where: {
        platformId,
        customerId,
        orderId,
        comboId: { not: null, in: comboIds },
        availableQuantity: {
          gt: 0,
        },
        isDeleted: filter.isDeleted,
        ...(
          !!isAvailable && {
            OR: [
              {
                isUsable: true,
              },
              {
                createdAt: {
                  gte: moment.tz('Asia/Bangkok').clone().startOf('day').toDate(),
                  lte: moment.tz('Asia/Bangkok').clone().endOf('day').toDate(),
                },
              },
            ],
          }
        ),
      },
      orderBy: [
        {
          createdAt: 'desc',
        },
        {
          id: 'asc',
        },
      ],
    });

    return services;
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.clinicServiceServiceWallet.findUnique({
      where: {
        platformId,
        id,
      },
    });
  }

  async getByIds(platformId: number, ids: number[]) {
    return this.prismaService.clinicServiceServiceWallet.findMany({
      where: {
        platformId,
        id: { in: ids },
      },
    });
  }

  async createMany(data: Prisma.ClinicServiceServiceWalletUncheckedCreateInput[]) {
    return this.prismaService.clinicServiceServiceWallet.createManyAndReturn({
      data,
    });
  }

  async deleteMany(platformId: number, ids: number[]) {
    return this.prismaService.clinicServiceServiceWallet.deleteMany({
      where: {
        platformId,
        id: {
          in: ids,
        },
      },
    });
  }

  async getProductsByOrderIdAndProductIds(platformId: number, orderIds: number[], productIds: number[], isCombo: boolean = false) {
    if (!productIds || productIds?.length === 0) {
      return [];
    }

    return this.prismaService.clinicServiceServiceWallet.findMany({
      where: {
        platformId,
        ...(isCombo ?
          { comboId: { in: productIds } } :
          { productId: { in: productIds } }
        ),
        orderId: { in: orderIds },
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  async findByOrderId(platformId: number, orderId: number) {
    return this.prismaService.clinicServiceServiceWallet.findMany({
      where: {
        platformId,
        orderId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findClosest(platformId: number, customerId: number, productId: number) {
    return this.prismaService.clinicServiceServiceWallet.findFirst({
      where: {
        platformId,
        customerId,
        productId,
        availableQuantity: {
          gt: 0,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async update(platformId: number, id: number, data: Prisma.ClinicServiceServiceWalletUncheckedUpdateInput) {
    return this.prismaService.clinicServiceServiceWallet.update({
      where: {
        platformId,
        id,
      },
      data,
    });
  }

  async getListServiceWalletForRollback(filter: {
    platformId: number,
    customerId: number,
    productIds: number[],
    comboIds: number[],
  }) {
    const {
      platformId, customerId, productIds, comboIds,
    } = filter;
    return this.prismaService.clinicServiceServiceWallet.findMany({
      where: {
        platformId,
        customerId,
        OR: [
          ...(productIds?.length ? [{
            productId: { in: productIds },
            comboId: null,
          }] : []),
          ...(comboIds?.length ? [{
            comboId: { in: comboIds },
          }] : []),
        ],
      },
      select: {
        id: true,
        availableQuantity: true,
      },
    });
  }

  async updateIsUsable(platformId: number, data: UpdateServiceWalletDto) {
    const { ids, isUsable } = data;

    return this.prismaService.clinicServiceServiceWallet.updateMany({
      where: {
        platformId,
        id: { in: ids },
      },
      data: {
        isUsable,
      },
    });
  }

  async findByProductIdAndAvailableQuantity(platformId: number, productId: number, quantity: number) {
    return this.prismaService.clinicServiceServiceWallet.findMany({
      where: {
        platformId,
        id: productId,
        availableQuantity: { gte: quantity },
      },
    });
  }

  async updateAdviceNurse(platformId: number, orderIds: number[], adviceNurse: string) {
    return this.prismaService.clinicServiceServiceWallet.updateMany({
      where: {
        platformId,
        orderId: { in: orderIds },
      },
      data: {
        adviceNurse,
      },
    });
  }

  async updateDoctorNotes(platformId: number, orderIds: number[], data: UpdateDoctorNotesDto) {
    return this.txHost.tx.clinicServiceServiceWallet.updateMany({
      where: {
        platformId,
        orderId: { in: orderIds },
        OR: [
          {
            productId: data.productId,
          },
          {
            comboId: data.productId,
          },
        ],
      },
      data: {
        doctorNotes: data.doctorNotes,
      },
    });
  }

  async delete(platformId: number, id: number) {
    return this.prismaService.clinicServiceServiceWallet.update({
      where: { platformId, id },
      data: {
        isDeleted: true,
      },
    });
  }

  async updateServiceWallet(platformId: number, id: number, data: Prisma.ClinicServiceServiceWalletUncheckedUpdateInput) {
    return this.txHost.tx.clinicServiceServiceWallet.updateMany({
      where: {
        platformId,
        id,
      },
      data,
    });
  }
}
