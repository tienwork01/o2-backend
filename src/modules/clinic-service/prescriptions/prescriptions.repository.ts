import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { updateMultiLineQuantity } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import moment from 'moment-timezone';

type UpdateQuantityValues =
  [platform_id: number, prescription_id: number, product_id: number, actual_purchase_quantity: number];

@Injectable()
export class PrescriptionsRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findByVisitId(platformId: number, visitId: number, includeItems = false, includeCategories = false) {
    const result = await this.prismaService.kysely.selectFrom('clinicServicePrescriptions as prescriptions')
      .selectAll('prescriptions')
      .$if(includeCategories, (qb) =>
        qb.leftJoin('clinicServiceCategories as warehouses', 'prescriptions.warehouseId', 'warehouses.id')
          .leftJoin('clinicServiceCategories as branches', 'prescriptions.branchId', 'branches.id')
          .leftJoin('clinicServiceCategories as customerGroup', 'prescriptions.customerGroupId', 'customerGroup.id')
          .select(['customerGroup.name as customerGroupName', 'customerGroup.color as customerGroupColor',
            'customerGroup.metadata as customerGroupMetadata', 'warehouses.name as warehouseName', 'branches.name as branchName',
            'branches.address as branchAddress',
            sql<string>`CAST(branches.metadata ->>'contactPhone' as TEXT)`.as('branchPhone'),
            sql<string>`CAST(branches.metadata ->>'nationalPrescriptionCode' as TEXT)`.as('branchNationalPrescriptionCode'),
            sql<string>`CAST(branches.metadata ->>'address' as TEXT)`.as('branchFullAddress')]))
      .$if(includeItems, ((qb) =>
        qb.select((eb) => [
          jsonArrayFrom(
            eb.selectFrom('clinicServicePrescriptionItems as items')
              .selectAll('items')
              .whereRef('items.prescriptionId', '=', 'prescriptions.id')
              .where('items.isActive', '=', true),
          ).as('items'),
        ])
      ))
      .where('prescriptions.platformId', '=', platformId)
      .where('prescriptions.visitId', '=', visitId)
      .executeTakeFirst();

    return result;
  }

  async findByVisitIds(platformId: number, visitIds: number[]) {
    return this.prismaService.clinicServicePrescription.findMany({
      where: {
        platformId,
        visitId: { in: visitIds },
      },
    });
  }

  async findByCode(platformId: number, prescriptionCode: string, includeItems = false, includeCategories = false) {
    return this.txHost.tx.clinicServicePrescription.findFirst({
      where: {
        platformId,
        code: prescriptionCode,
      },
      include: {
        ...(includeItems && {
          items: {
            where: {
              isActive: true,
            },
          },
        }),
        branch: includeCategories,
      },
    });
  }

  async createPrescriptionAndPrescriptionItems(
    prescription: Prisma.ClinicServicePrescriptionUncheckedCreateWithoutItemsInput,
    items: Prisma.ClinicServicePrescriptionItemUncheckedCreateWithoutPrescriptionInput[] = [],
  ) {
    return this.txHost.withTransaction(async () => {
      const createdPrescription = await this.txHost.tx.clinicServicePrescription.create({
        data: {
          ...prescription,
          ...(!!items.length && {
            items: {
              create: items,
            },
          }),
        },
      });

      const subfix = createdPrescription?.id.toString(36).toUpperCase().padStart(2, '0').slice(-2);

      const updatedPrescription = await this.txHost.tx.clinicServicePrescription.update({
        where: { id: createdPrescription.id },
        data: { code: createdPrescription.code + subfix },
      });

      return {
        ...createdPrescription,
        code: updatedPrescription.code,
      };
    });
  }

  async createPrescriptionItems(
    platformId: number,
    prescriptionId: number,
    items: Prisma.ClinicServicePrescriptionItemUncheckedCreateWithoutPrescriptionInput[],
  ) {
    return this.txHost.tx.clinicServicePrescriptionItem.createMany({
      data: items.map((item) => ({
        ...item,
        platformId,
        prescriptionId,
      })),
    });
  }

  async deletePrescriptionAdditionalItems(
    prescriptionId: number,
  ) {
    return this.txHost.tx.clinicServicePrescriptionItem.deleteMany({
      where: {
        prescriptionId,
        isAdditionalItemFromOrder: true,
      },
    });
  }

  async updatePrescription(platformId: number, prescriptionId: number, data: Prisma.ClinicServicePrescriptionUncheckedUpdateInput) {
    const result = await this.txHost.tx.clinicServicePrescription.update({
      where: {
        platformId,
        id: prescriptionId,
      },
      data,
    });

    return result;
  }

  async updatePrescriptionItems(
    platformId: number,
    prescriptionId: number,
    items: Prisma.ClinicServicePrescriptionItemUncheckedCreateWithoutPrescriptionInput[],
  ) {
    await this.txHost.tx.clinicServicePrescriptionItem.updateMany({
      where: {
        platformId,
        prescriptionId,
      },
      data: {
        isActive: false,
      },
    });

    const result = await this.txHost.tx.clinicServicePrescription.update({
      where: {
        platformId,
        id: prescriptionId,
      },
      data: {
        items: {
          create: items,
        },
      },
    });

    return result;
  }

  async updateActualPurchaseQuantityInPrescription(
    platformId: number,
    prescriptionId: number,
    items: {
      productId: number,
      actualPurchaseQuantity: number,
    }[],
    operation: 'increment' | 'decrement',
  ) {
    const result = await updateMultiLineQuantity<UpdateQuantityValues>(
      this.txHost.tx,
      'clinic_service_prescription_items',
      'actual_purchase_quantity',
      ['platform_id', 'prescription_id', 'product_id'],
      operation === 'increment' ? '+' : '-',
      items.map((item) => [platformId, prescriptionId, item.productId, item.actualPurchaseQuantity]),
    );

    return result;
  }

  async findByPrescriptionId(platformId: number, prescriptionId: number) {
    return this.prismaService.clinicServicePrescriptionItem.findMany({
      where: {
        platformId,
        prescriptionId,
      },
    });
  }

  async findPrescriptionsByCodes(platformId: number, codes: string[]) {
    return this.prismaService.clinicServicePrescription.findMany({
      where: {
        platformId,
        code: { in: codes },
      },
      include: {
        items: {
          where: {
            isActive: true,
          },
          select: {
            productId: true,
          },
        },
      },
    });
  }

  async findPrescriptionByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.clinicServicePrescription.findMany({
      where: {
        platformId,
        visit: {
          customerId,
          isActive: true,
        },
        createdAt: {
          gte: moment.tz('2023-01-01', 'Asia/Bangkok').utc().toDate(),
        },
      },
      orderBy: {
        createdAt: SortOrder.ASC,
      },
      include: {
        visit: {
          select: {
            staffLegalName: true,
            staffName: true,
            createdAt: true,
          },
        },
        items: {
          where: {
            isActive: true,
          },
        },
        branch: true,
      },
    });
  }

  async createPrescriptionHistory(data: Prisma.ClinicServicePrescriptionHistoryUncheckedCreateInput) {
    return this.txHost.tx.clinicServicePrescriptionHistory.create({
      data,
    });
  }

  async findPrescriptionItemById(platformId: number, itemId: number) {
    return this.prismaService.clinicServicePrescriptionItem.findFirst({
      where: {
        platformId,
        id: itemId,
      },
    });
  }

  async removeIsAdditionalStatus(platformId: number, itemId: number) {
    return this.prismaService.clinicServicePrescriptionItem.update({
      where: {
        platformId,
        id: itemId,
      },
      data: {
        isAdditionalItemFromOrder: false,
      },
    });
  }

  async findPrescriptionById(platformId: number, prescriptionId: number) {
    return this.prismaService.clinicServicePrescription.findFirst({
      where: {
        platformId,
        id: prescriptionId,
      },
    });
  }

  async getPrescriptionsByCodes(codes: string[]) {
    return this.prismaService.clinicServicePrescription.findMany({
      where: {
        code: { in: codes },
        isActive: true,
      },
      select: {
        code: true,
        items: {
          where: {
            isActive: true,
          },
          select: {
            productId: true,
            morningDosage: true,
            afternoonDosage: true,
            eveningDosage: true,
            noonDosage: true,
            usageDaysPerPeriod: true,
            usagePeriodUnit: true,
          },
        },
      },
    });
  }
}
