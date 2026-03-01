import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { Injectable } from '@nestjs/common';
import { UserHaveCommissions, UserMatchCommission } from '@n-modules/report-service/reports.recipe';

@Injectable()
export class ReportRepositoryHelper {
  constructor(
    private readonly prismaService: PrismaReportService,
  ) {
  }

  // Single query to get user title from auth service categories
  async singleQueryGetUserTitleOnAuthServiceUsersOnCategories(userIds: number[], titleIds?: number[]) {
    return this.prismaService.authServiceUsersOnCategories.findMany({
      where: {
        userId: {
          in: userIds,
        },
        ...(titleIds ? {
          categoryId: {
            in: titleIds,
          },
        } : { titleIds }),
      },
      select: {
        category: {
          select: {
            name: true,
            categoryType: true,
          },
        },
        categoryId: true,
        userId: true,
      },
    });
  }

  // Get clinic service prescription on clinicServicePrescription by codes
  async singleQueryGetClinicServicePrescriptions(codes: string[]) {
    const clinicPrescriptions = await this.prismaService.clinicServicePrescription.findMany({
      where: {
        code: {
          in: codes,
        },
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        createdById: true,
        createdByName: true,
        visit: true,
        items: {
          where: {
            isActive: true,
          },
          select: {
            sku: true,
            prescriptionId: true,
            isAdditionalItemFromOrder: true,
          },
        },
      },
    });
    return clinicPrescriptions.map((clinicPrescription) => ({
      ...clinicPrescription,
      items: clinicPrescription.items.filter((item) => !item.isAdditionalItemFromOrder),
    }));
    // const createdByIds = clinicPrescriptions.map((clinicPrescription) => clinicPrescription.createdById);
    // const users = createdByIds
  }

  async singleQueryGetSKUsValidOnClinicServicePrescriptionItems(skus: string[]) {
    const items = await this.prismaService.clinicServicePrescriptionItem.findMany({
      where: {
        sku: {
          in: skus,
        },
      },
      select: {
        sku: true,
        isAdditionalItemFromOrder: true,
      },
    });
    return items.filter((item) => !item.isAdditionalItemFromOrder);
  }

  async singleQueryGetUoms(uomIds: number[]) {
    return this.prismaService.orderServiceCategory.findMany({
      where: {
        id: {
          in: uomIds,
        },
      },
      select: {
        id: true,
        name: true,
      },
    });
  }

  // Helper function to get users who have commissions based on product and user ids
  async singleQueryGetUserHaveCommissions(
    productIds: number[],
    userIds: number[],
    type: number = 2,
    addTitleIds: number[] = [],
  ): Promise<UserHaveCommissions[]> {
    const commissions = await this.prismaService.productServiceCommission.findMany({
      where: {
        productId: {
          in: productIds,
        },
        typeId: {
          equals: type, // Only consider type commissions, 1 for order, 2 for usage
        },
      },
      select: {
        id: true,
        titleId: true,
        productId: true,
        commissionRate: true,
        commissionCash: true,
        start: true,
        end: true,
      },
    });

    const titleIds = commissions?.map((commission) => commission.titleId);

    const userMatchCommissions: UserMatchCommission[] = await this.singleQueryGetUserTitleOnAuthServiceUsersOnCategories(userIds, [...titleIds, ...addTitleIds]);

    // Map the results with the user commissions by title of user
    return userMatchCommissions.map((userMatchCommission) => {
      const userCommissions = commissions.filter((commission) => userMatchCommission.categoryId === commission.titleId);
      return {
        userId: userMatchCommission.userId,
        titleName: userMatchCommission.category?.name,
        titleId: userMatchCommission.categoryId,
        userCommissions,
      };
    });
  }
}
