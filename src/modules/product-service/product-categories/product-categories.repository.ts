import { Injectable } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { sql } from 'kysely';

import { Errors, SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { BaseException } from '@n-exceptions';
import { allRecordsCondition } from '@n-utils';
import { Repository } from './dto/repository.dto';

@Injectable()
export class ProductCategoryRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async create(
    input: Omit<Prisma.ProductServiceProductCategoryCreateInput, 'left' | 'right'>,
  ): Promise<Repository.ProductServiceProductCategory> {
    const {
      name, parentId, platformId, isActive,
    } = input;

    const createdCategory = await this.prismaService.$transaction(
      async (prismaTx) => {
        await prismaTx.$executeRaw`SELECT * FROM product_service_product_category WHERE platform_id = ${platformId} FOR UPDATE`;

        let left = 1;
        let right = 2;

        // If parentId is null, then it's a root category
        if (!parentId) {
          const maxRightCategory =
            await prismaTx.productServiceProductCategory.findFirst({
              where: {
                platformId,
              },
              orderBy: {
                right: SortOrder.DESC,
              },
            });

          const maxRight = maxRightCategory?.right ?? 0;
          left = maxRight + 1;
          right = maxRight + 2;
        }

        if (parentId) {
          const parentCategory =
            await prismaTx.productServiceProductCategory.findFirstOrThrow({
              where: {
                id: parentId,
                platformId,
              },
            });

          await prismaTx.productServiceProductCategory.updateMany({
            data: { left: { increment: 2 } },
            where: {
              left: { gte: parentCategory.right },
              platformId,
            },
          });

          await prismaTx.productServiceProductCategory.updateMany({
            data: { right: { increment: 2 } },
            where: {
              right: { gte: parentCategory.right },
              platformId,
            },
          });

          left = parentCategory.right;
          right = parentCategory.right + 1;
        }

        const category = await prismaTx.productServiceProductCategory.create({
          data: {
            name,
            platformId,
            parentId,
            left,
            right,
            isActive,
          },
        });

        return category;
      },
    );

    return createdCategory;
  }

  async update(
    params: Repository.UpdateProductCategoryParams,
  ): Promise<Repository.ProductServiceProductCategory> {
    const {
      id, name, parentId, platformId, isActive,
    } = params;

    const updatedCategory = await this.prismaService.$transaction(
      async (prismaTx) => {
        if (parentId) {
          // move node to new parent
          await this.moveNode(
            prismaTx as PrismaService,
            id,
            platformId,
            parentId,
          );
        }

        // update current node information
        const currentCategory =
          await prismaTx.productServiceProductCategory.update({
            where: {
              id,
              platformId,
            },
            data: {
              name,
              parentId,
              isActive,
            },
          });

        // update siblings status
        await prismaTx.productServiceProductCategory.updateMany({
          data: { isActive },
          where: {
            left: { gt: currentCategory.left },
            right: { lt: currentCategory.right },
            platformId,
          },
        });

        return currentCategory;
      },
    );

    return updatedCategory;
  }

  async moveNode(
    tx: PrismaClient,
    id: number,
    platformId: number,
    newParentId: number | null,
  ) {
    await tx.$executeRaw`SELECT * FROM product_service_product_category WHERE platform_id = ${platformId} FOR UPDATE`;

    const currentCategory =
      await tx.productServiceProductCategory.findFirstOrThrow({
        where: {
          id,
          platformId,
        },
      });

    const newParentCategory =
      await tx.productServiceProductCategory.findFirstOrThrow({
        where: {
          id: newParentId,
          platformId,
        },
      });

    // check if new parent is a descendant of current node
    if (
      newParentCategory.left >= currentCategory.left &&
      newParentCategory.right <= currentCategory.right
    ) {
      throw new BaseException(Errors.PRODUCT.CANNOT_UPDATE_PARENT_CATEGORY_TO_CHILD);
    }

    // calculate position adjustment variables
    const width = currentCategory.right - currentCategory.left + 1;
    let offset = newParentCategory.right - currentCategory.left;
    let tmpPos = currentCategory.left;

    // backwards movement must account for new space
    if (offset < 0) {
      offset -= width;
      tmpPos += width;
    }

    // create new space for subtree
    await tx.productServiceProductCategory.updateMany({
      data: {
        left: { increment: width },
      },
      where: {
        left: { gte: newParentCategory.right },
        platformId,
      },
    });

    await tx.productServiceProductCategory.updateMany({
      data: {
        right: { increment: width },
      },
      where: {
        right: { gte: newParentCategory.right },
        platformId,
      },
    });

    // move subtree into new space
    await tx.productServiceProductCategory.updateMany({
      data: {
        left: { increment: offset },
        right: { increment: offset },
      },
      where: {
        left: { gte: tmpPos },
        right: { lt: tmpPos + width },
        platformId,
      },
    });

    // remove old space vacated by subtree
    await tx.productServiceProductCategory.updateMany({
      data: {
        left: { decrement: width },
      },
      where: {
        left: { gt: currentCategory.right },
        platformId,
      },
    });

    await tx.productServiceProductCategory.updateMany({
      data: {
        right: { decrement: width },
      },
      where: {
        right: { gt: currentCategory.right },
        platformId,
      },
    });
  }

  /**
   *
   * @param platformId
   * @param parentId
   * @returns the parent category and its siblings
   */
  async findSiblingsByParentId(
    platformId: number,
    parentId: number | null,
    isActive?: boolean,
  ): Promise<Repository.ProductServiceProductCategory[]> {
    const parentCategory =
      await this.prismaService.productServiceProductCategory.findMany({
        where: {
          platformId,
          parentId,
          ...allRecordsCondition,
          ...(isActive !== undefined && { isActive }),
        },
        orderBy: [
          { parentId: SortOrder.ASC },
          { name: SortOrder.ASC },
        ],
      });

    return parentCategory;
  }

  async checkCategoryExists(id: number, platformId: number, isActive?: boolean): Promise<boolean> {
    const category =
      await this.prismaService.productServiceProductCategory.findFirst({
        where: {
          id,
          platformId,
          ...allRecordsCondition,
          ...(isActive !== undefined && { isActive }),
        },
        select: {
          id: true,
        },
      });

    return !!category;
  }

  async checkCategoryNameExists(
    platformId: number,
    parentId: number | null,
    name: string,
  ): Promise<boolean> {
    const category =
      await this.prismaService.productServiceProductCategory.findFirst({
        where: {
          platformId,
          parentId,
          name,
          ...allRecordsCondition,
        },
        select: {
          id: true,
        },
      });

    return !!category;
  }

  async findById(
    id: number,
    platformId: number,
  ): Promise<Repository.ProductServiceProductCategory> {
    const category =
      await this.prismaService.productServiceProductCategory.findFirst({
        where: {
          id,
          platformId,
          ...allRecordsCondition,
        },
      });

    return category;
  }

  async findAllDescendantCategoriesByParentId(
    platformId: number,
    parentIds: number[],
  ) {
    const siblings = await this.prismaService.kysely.selectFrom('productServiceProductCategory as child')
      .select('id')
      .where('child.platformId', '=', platformId)
      .where(({ exists, selectFrom }) => exists(
        selectFrom('productServiceProductCategory as parent')
          .selectAll()
          .whereRef('child.left', '>=', 'parent.left')
          .whereRef('child.right', '<=', 'parent.right')
          .where('parent.id', 'in', parentIds),
      ))
      .distinct()
      .execute();

    return siblings?.map((item) => item.id);
  }

  async getForTemplate(platformId: number) {
    return this.prismaService.kysely
      .withRecursive('category_tree', (qb) =>
        qb
          .selectFrom('productServiceProductCategory')
          .select([
            'id',
            'name',
            'parentId',
            sql<string>`CAST(name AS TEXT)`.as('full_path'),
          ])
          .where('platformId', '=', platformId)
          .where('parentId', 'is', null)
          .unionAll(
            qb
              .selectFrom('productServiceProductCategory as child')
              .innerJoin('category_tree as parent', 'child.parentId', 'parent.id')
              .select([
                'child.id',
                'child.name',
                'child.parentId',
                sql<string>`CONCAT(parent.full_path, ' / ', child.name)`.as(
                  'full_path',
                ),
              ]),
          ))
      .selectFrom('category_tree')
      .select(['id', 'full_path'])
      .execute();
  }

  async findByIds(platformId: number, ids: number[]) {
    return this.prismaService.productServiceProductCategory.findMany({
      where: {
        id: { in: ids },
        platformId,
        ...allRecordsCondition,
      },
    });
  }

  async findAllParentCategoriesById(
    platformId: number,
    id: number,
  ): Promise<{
      id: number;
      allParentIds: number[];
    }> {
    const currentCategory = await this.prismaService.productServiceProductCategory.findFirst({
      where: {
        id,
        platformId,
      },
    });

    if (!currentCategory) {
      return {
        id,
        allParentIds: [],
      };
    }

    const parentCategories = await this.prismaService.productServiceProductCategory.findMany({
      where: {
        platformId,
        left: { lt: currentCategory.left },
        right: { gt: currentCategory.right },
      },
      orderBy: {
        left: SortOrder.DESC,
      },
    });

    return {
      id: currentCategory.id,
      allParentIds: parentCategories.map((item) => item.id),
    };
  }
}
