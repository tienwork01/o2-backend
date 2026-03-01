import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';

interface FilterMobileUsersRepository {
  page: number;
  pageSize: number;
  search?: string;
  titleIds: number[];
  exceptIds?: number[];
}

@Injectable()
export class MobileUsersRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  public async findAll(platformId: number, filter: FilterMobileUsersRepository) {
    const result = await this.prisma.authServiceUser.findMany({
      select: {
        id: true,
        name: true,
      },
      where: {
        userCategories: {
          some: {
            categoryId: {
              in: filter.titleIds,
            },
          },
        },
        ...(filter.search && {
          name: {
            contains: filter.search,
            mode: 'insensitive',
          },
        }),
        ...(filter.exceptIds && {
          id: {
            notIn: filter.exceptIds,
          },
        }),
        platformId,
      },
      orderBy: {
        id: 'desc',
      },
      skip: (filter.page - 1) * filter.pageSize,
      take: filter.pageSize,
    });

    return result;
  }

  public async findActiveStaffsByIds(platformId: number, staffIds: number[]) {
    return this.prisma.authServiceUser.findMany({
      select: {
        id: true,
      },
      where: { id: { in: staffIds }, platformId, isActive: true },
    });
  }
}
