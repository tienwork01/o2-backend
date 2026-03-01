import { Errors, SortOrder } from '@n-constants';
import { COMMON_CONSTANT } from '@n-constants/common.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { BaseException } from '@n-exceptions';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { CreateCustomerParams } from './dto/create-customer.dto';
import { FilterCustomerParams } from './dto/filter-customer.dto';
import { UpdateCustomerParams } from './dto/update-customer.dto';

type CreateCustomer = Omit<CreateCustomerParams, 'images' | 'notificationPreferences'> & { tierId: number };

@Injectable()
export class CustomerRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findCustomers(platformId: number, filter: FilterCustomerParams) {
    const {
      page = COMMON_CONSTANT.DEFAULT_PAGE,
      pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE,
      groupIds,
      tierIds,
      search,
      staffIds,
      creatorIds,
      from,
      to,
      sortBy,
      sortDirection,
      contactChannelIds,
    } = filter;

    const conditions: any[] = [];
    const MAX_INT32 = 2_147_483_647;

    if (search) {
      const endsWithSpace = /\s$/.test(search);
      const searchTrimmed = search.trim();
      const isNumeric = /^\d+$/.test(searchTrimmed);
      const hasLetters = /[a-zA-Z]/.test(search);

      // Case 1: String with trailing space + numeric -> Search by ID
      if (endsWithSpace && isNumeric) {
        const num = Number(searchTrimmed);

        // Check if number is valid and within INT32 range
        if (!Number.isNaN(num) && num <= MAX_INT32) {
          conditions.push({
            OR: [
              { id: { equals: num } },
              { oldId: { equals: num } }
            ]
          });
        } else {
          // Number too large or invalid, return empty result
          conditions.push({ id: { equals: -1 } });
        }
      }
      // Case 2: Contains letters -> Search by name
      else if (hasLetters) {
        conditions.push({
          name: { contains: search, mode: 'insensitive' },
        });
      }
      // Case 3: Numeric string
      else if (isNumeric) {
        const startsWithZero = searchTrimmed.startsWith('0');

        // Case 3a: Starts with 0 -> Phone only
        if (startsWithZero) {
          conditions.push({
            phone: { contains: search, mode: 'insensitive' },
          });
        }
        // Case 3b: Doesn't start with 0 -> Try ID first, fallback to phone
        else {
          const num = Number(searchTrimmed);
          const orConditions = [];

          // Add ID conditions if valid
          if (!Number.isNaN(num) && num <= MAX_INT32) {
            orConditions.push(
              { id: { equals: num } },
              { oldId: { equals: num } }
            );
          }

          // Always add phone search as fallback
          orConditions.push({
            phone: { contains: search, mode: 'insensitive' },
          });

          conditions.push({ OR: orConditions });
        }
      }
    }

    const whereCondition: Prisma.CustomerServiceCustomerWhereInput = {
      platformId,
      ...(groupIds?.length && { groupId: { in: groupIds } }),
      ...(tierIds?.length && { tierId: { in: tierIds } }),
      ...(contactChannelIds?.length && { contactChannelId: { in: contactChannelIds } }),
      ...(conditions.length ? { OR: conditions } : undefined),
      ...(staffIds?.length && {
        staffAssignments: { some: { staffId: { in: staffIds }, isActive: true } },
      }),
      ...(creatorIds?.length && {
        creatorId: { in: creatorIds },
      }),
      ...(from && to && {
        createdAt: { gte: from, lte: to },
      }),

    };

    const totalPromise = this.prismaService.customerServiceCustomer.count({
      where: whereCondition,
    });

    const dataPromise = this.prismaService.customerServiceCustomer.findMany({
      where: whereCondition,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        avatarUrl: true,
        studentDueDate: true,
        identificationNumber: true,
        sex: true,
        birth: true,
        province: true,
        district: true,
        ward: true,
        address: true,
        isActive: true,
        group: { select: { id: true, name: true, color: true } },
        tier: { select: { id: true, name: true, color: true } },
        staffAssignments: {
          select: {
            id: true, staffName: true, staffPhone: true, staffTitleId: true, title: { select: { id: true, name: true } },
          },
          where: { isActive: true },
        },
        creatorId: true,
        creatorName: true,
        creatorTitle: { select: { id: true, name: true, color: true } },
        createdAt: true,
        updatedAt: true,
        oldId: true,
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: [{ isActive: SortOrder.DESC }, {
        createdAt: sortBy === 'createdAt' ? (sortDirection as SortOrder) : SortOrder.DESC,
      }],
    });

    return Promise.all([totalPromise, dataPromise]);
  }

  async exportCustomers(
    platformId: number,
    filter: FilterCustomerParams,
    offset: number,
    limit: number,
  ) {
    const {
      groupIds,
      tierIds,
      search,
      staffIds,
      creatorIds,
      from,
      to,
      contactChannelIds,
    } = filter;

    const conditions: any[] = [];

    if (search) {
      // Check if search ends with space
      const endsWithSpace = /\s$/.test(search);
      const searchTrimmed = search.trim();
      const isNumeric = /^\d+$/.test(searchTrimmed);
      const startsWithZero = searchTrimmed.startsWith('0');

      if (endsWithSpace && isNumeric) {
        // If the string has a trailing space and is numeric, search by ID/oldId with LIKE pattern
        const searchPattern = `%${searchTrimmed}%`;
        const matchingIds = await this.prismaReplicaService.$queryRaw<{ id: number }[]>`
          SELECT id FROM customer_service_customers
          WHERE platform_id = ${platformId}
            AND CAST(id AS TEXT) LIKE ${searchPattern}
        `;
        const matchingOldIds = await this.prismaReplicaService.$queryRaw<{ old_id: number }[]>`
          SELECT old_id FROM customer_service_customers
          WHERE platform_id = ${platformId}
            AND old_id IS NOT NULL
            AND CAST(old_id AS TEXT) LIKE ${searchPattern}
        `;

        const idList = matchingIds.map((r) => r.id);
        const oldIdList = matchingOldIds.map((r) => r.old_id).filter((id) => id !== null) as number[];

        if (idList.length > 0 || oldIdList.length > 0) {
          conditions.push({
            OR: [
              ...(idList.length > 0 ? [{ id: { in: idList } }] : []),
              ...(oldIdList.length > 0 ? [{ oldId: { in: oldIdList } }] : []),
            ],
          });
        } else {
          conditions.push({ id: { equals: -1 } });
        }
      } else if (!isNumeric) {
        // String is not a number, search by name
        conditions.push({
          name: { contains: search, mode: 'insensitive' },
        });
      } else {
        // String is numeric and does not end with space
        if (startsWithZero) {
          conditions.push({ phone: { startsWith: search, mode: 'insensitive' } });
        } else {
          const num = Number(searchTrimmed);
          const MAX_INT32 = 2_147_483_647;
          if (!Number.isNaN(num) && num <= MAX_INT32) {
            conditions.push(
              { id: { equals: num } },
              { oldId: { equals: num } }
            );
          }
          conditions.push({
            phone: { contains: search, mode: 'insensitive' },
          });
        }
      }
    }

    const whereCondition: Prisma.CustomerServiceCustomerWhereInput = {
      platformId,
      ...(groupIds?.length && { groupId: { in: groupIds } }),
      ...(tierIds?.length && { tierId: { in: tierIds } }),
      ...(contactChannelIds?.length && { contactChannelId: { in: contactChannelIds } }),
      ...(conditions.length ? { OR: conditions } : undefined),
      ...(staffIds?.length && {
        staffAssignments: { some: { staffId: { in: staffIds }, isActive: true } },
      }),
      ...(creatorIds?.length && {
        creatorId: { in: creatorIds },
      }),
      ...(from && to && {
        createdAt: { gte: from, lte: to },
      }),
    };

    return this.prismaReplicaService.customerServiceCustomer.findMany({
      where: whereCondition,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        avatarUrl: true,
        studentDueDate: true,
        identificationNumber: true,
        sex: true,
        birth: true,
        province: true,
        district: true,
        ward: true,
        address: true,
        isActive: true,
        group: { select: { id: true, name: true, color: true } },
        tier: { select: { id: true, name: true, color: true } },
        referrerCustomer: { select: { name: true, phone: true } },
        contactChannel: { select: { name: true } },
        companySource: { select: { name: true } },
        tiktoker: { select: { name: true } },
        occupation: true,
        ethnicity: true,
        healthId: true,
        notificationPreferences: { select: { type: true } },
        images: { select: { url: true } },
        staffAssignments: { select: { staffName: true, title: { select: { name: true } } } },
        accumulatedPoint: true,
        loyaltyPoint: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,

    });
  }

  async getCustomerById(id: number) {
    const customer = await this.prismaService.customerServiceCustomer.findFirst({
      where: {
        id,
      },
    });
    return customer;
  }

  async findCustomerByOldId(platformId: number, oldId: number) {
    return this.prismaService.customerServiceCustomer.findFirst({
      where: {
        oldId,
        platformId,
      },
    });
  }

  async findCustomersByIds(platformId: number, customerIds: number[]) {
    return this.prismaService.customerServiceCustomer.findMany({
      where: { id: { in: customerIds }, platformId },
      include: {
        group: true,
        tier: true,
        guardians: {
          where: { isActive: true },
        },
      },
    });
  }

  async createCustomer(
    platformId: number,
    data: CreateCustomer,
    images: Prisma.CustomerServiceImageCreateManyCustomerInput[],
  ) {
    return this.txHost.tx.customerServiceCustomer.create({
      data: {
        platformId,
        ...data,
        ...(images.length && {
          images: {
            createMany: {
              data: images,
            },
          },
        }),
      },
      include: {
        group: true,
        tier: true,
      },
    });
  }

  async updateCustomerById(
    platformId: number,
    id: number,
    data: Omit<UpdateCustomerParams, 'notificationPreferences' | 'images'>,
    images: string[],
  ) {
    await this.txHost.tx.customerServiceImage.updateMany({
      where: {
        platformId,
        customerId: id,
        isActive: true,
      },
      data: { isActive: false },
    });

    const updatedCustomer = await this.txHost.tx.customerServiceCustomer.update({
      where: {
        platformId,
        id,
      },
      data: {
        ...data,
        ...(images?.length && {
          images: {
            createMany: {
              data: images?.map((url) => ({ platformId, url })),
            },
          },
        }),
      },
      include: {
        group: true,
        tier: true,
      },
    });

    return updatedCustomer;
  }

  async checkUniquePhone(platformId: number, phone: string) {
    return this.prismaService.customerServiceCustomer.findFirst({
      where: {
        phone,
        platformId,
      },
    });
  }

  async checkUniqueEmail(platformId: number, email: string) {
    const result = await this.prismaService.customerServiceCustomer.findFirst({
      where: {
        email,
        platformId,
      },
    });

    if (result !== null) throw new BaseException(Errors.CUSTOMER.EMAIL_EXISTED);
  }

  async findOne(platformId: number, id: number) {
    return this.prismaService.customerServiceCustomer.findFirst({
      where: {
        platformId,
        id,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        avatarUrl: true,
        studentDueDate: true,
        identificationNumber: true,
        sex: true,
        birth: true,
        province: true,
        district: true,
        ward: true,
        address: true,
        isActive: true,
        loyaltyPoint: true,
        accumulatedPoint: true,
        group: {
          select: {
            id: true, name: true, color: true, metadata: true,
          },
        },
        tier: { select: { id: true, name: true, color: true } },
        companySource: true,
        referrerCustomer: {
          select: { id: true, name: true, phone: true },
        },
        images: { where: { isActive: true } },
        contactChannel: { select: { name: true } },
        tiktoker: true,
        notificationPreferences: true,
        ethnicity: true,
        occupation: true,
        healthId: true,
        createdAt: true,
        updatedAt: true,
        staffAssignments: {
          where: { isActive: true },
          include: {
            title: true,
          },
          orderBy: {
            createdAt: SortOrder.DESC,
          },
        },
        creatorName: true,
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        creatorId: true,
        appointmentDeliveryMethod: true,
        guardians: {
          where: { isActive: true },
        },
        mobileAppStatus: true,
        mobileAppReason: true,
      },
    });
  }

  async findByPhone(platformId: number, customerPhone: string) {
    return this.prismaService.customerServiceCustomer.findFirst({
      where: {
        platformId,
        phone: customerPhone,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        oldId: true,
      },
    });
  }

  async create(customerCreateArgs: Prisma.CustomerServiceCustomerCreateArgs) {
    return this.prismaService.customerServiceCustomer.create(
      customerCreateArgs,
    );
  }

  async update(
    id: number,
    platformId: number,
    customerUpdateInput: Prisma.CustomerServiceCustomerUpdateInput,
  ) {
    return this.prismaService.customerServiceCustomer.update({
      where: {
        id,
        platformId,
      },
      data: customerUpdateInput,
      include: {
        group: true,
        tier: true,
      },
    });
  }

  async findCustomersByPhone(platformId: number, phones: string[]) {
    return this.prismaService.customerServiceCustomer.findMany({
      where: {
        platformId,
        phone: { in: phones },
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        avatarUrl: true,
        studentDueDate: true,
        identificationNumber: true,
        sex: true,
        birth: true,
        province: true,
        district: true,
        ward: true,
        address: true,
        isActive: true,
        loyaltyPoint: true,
        accumulatedPoint: true,
        group: { select: { id: true, name: true, color: true } },
        tier: { select: { id: true, name: true, color: true } },
        companySource: true,
        referrerCustomer: {
          select: { id: true, name: true, phone: true },
        },
        images: { where: { isActive: true } },
        contactChannel: true,
        tiktoker: true,
        notificationPreferences: true,
        ethnicity: true,
        occupation: true,
        healthId: true,
        createdAt: true,
        updatedAt: true,
        staffAssignments: {
          include: {
            title: true,
          },
          orderBy: {
            createdAt: SortOrder.DESC,
          },
        },
        creatorName: true,
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
      },
    });
  }

  async findTierWithAccumulatedPoint(platformId: number, accumulatedPoint: number) {
    return this.prismaService.customerServiceTier.findFirst({
      where: {
        platformId,
        minAccumulatedPoint: { lte: accumulatedPoint },
        maxAccumulatedPoint: { gt: accumulatedPoint },
      },
    });
  }
}
