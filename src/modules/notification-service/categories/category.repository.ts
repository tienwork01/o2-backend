import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { CategoryType, NotificationServiceCategory } from '@prisma/client';
import { sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) { }

  getCategories(
    platformId: number,
    type: CategoryType,
  ): Promise<NotificationServiceCategory[]> {
    return this.prisma.notificationServiceCategory.findMany({
      where: {
        categoryType: type,
        platformId,
      },
    });
  }

  async checkCategoriesExistence(ids: number[], platformId: number, type?: CategoryType) {
    const checkCategoriesExistence =
      await this.prisma.notificationServiceCategory.findMany({
        select: {
          id: true,
        },
        where: {
          id: {
            in: ids,
          },
          platformId,
          categoryType: type ?? undefined,
        },
      });

    return checkCategoriesExistence.length === ids.length;
  }

  async separateCategories(categories: number[]) {
    if (!categories || !categories.length) {
      return [];
    }

    const categoriesResult = await this.prisma.notificationServiceCategory.findMany({
      where: {
        id: {
          in: categories,
        },
        ...allRecordsCondition,
      },
    });

    const groupedIds: { [key: string]: number[] } = {};

    categoriesResult.forEach((item) => {
      const { id, categoryType } = item;
      if (!groupedIds[categoryType]) {
        groupedIds[categoryType] = [id];
      } else {
        groupedIds[categoryType].push(id);
      }
    });

    const categoryConditions: number[][] = Object.values(groupedIds);

    return categoryConditions;
  }

  getForTemplate(
    platformId: number,
    type: CategoryType,
  ) {
    return this.prisma.notificationServiceCategory.findMany({
      where: {
        categoryType: type,
        platformId,
      },
      select: {
        id: true,
        name: true,
      },
    });
  }

  getCategoryByName(name: string, platformId: number, type?: CategoryType) {
    return this.prisma.notificationServiceCategory.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
        platformId,
        categoryType: type ?? undefined,
      },
    });
  }

  async getCategoryById(
    platformId: number,
    id: number,
    type: CategoryType,
  ): Promise<NotificationServiceCategory | null> {
    return this.prisma.notificationServiceCategory.findFirst({
      where: {
        platformId,
        id,
        categoryType: type,
        ...allRecordsCondition,
      },
    });
  }

  async getCategoriesByType(platformId: number, type: CategoryType) {
    if (type !== CategoryType.complaint_group_topic && type !== CategoryType.complaint_title) {
      return undefined;
    }

    // Dùng tạm
    const result = await this.prisma.kysely.selectFrom('categoryServiceCategories as c')
      .where('c.platformId', '=', platformId)
      .where('c.isActive', '=', true)
      .where(sql<string>`c.category_type::TEXT`, '=', type)
      .select((eb) => [
        'c.id',
        'c.name',
        jsonArrayFrom(
          eb.selectFrom('notificationServiceCategories as child')
            .select(['child.id', 'child.name'])
            .$if(type === CategoryType.complaint_title, (qb) =>
              qb.whereRef(sql<string>`child.metadata->>'complaintTitleId'`, '=', sql`c.id::text`))
            .$if(type === CategoryType.complaint_group_topic, (qb) =>
              qb.whereRef(sql<string>`child.metadata->>'complaintGroupTopicId'`, '=', sql`c.id::text`))
            .where('child.isActive', '=', true),
        ).as('categories'),
      ])
      .execute();

    return result;
  }
}
