import { PrismaService } from '@n-database/prisma/prisma.service';
import { Repository } from '@n-modules/auth-service/users/dto/repository.dto';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { AuthServiceUser, CategoryType, Prisma } from '@prisma/client';
import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';

@Injectable()
export class UsersRepository {
  constructor(
    private readonly prismaReplica: PrismaReplicaService,
    private readonly prisma: PrismaService,
  ) { }

  async createUser(newUserData: AuthServiceUser) {
    return this.prisma.authServiceUser.create({
      data: newUserData,
    });
  }

  async findListUser({
    platformId,
    searchQuery,
    categoryIdsGroupByType = [],
    roleIds = [],
    staffIds,
    limit,
    offset,
    statuses = [true],
    isPharmacist,
  }: Repository.FindListUserParams, isExport: boolean = false) {
    const prismaOrm = isExport ? this.prismaReplica : this.prisma;
    let basedQuery = prismaOrm.kysely
      .selectFrom('authServiceUsers as u')
      .where('u.platformId', '=', platformId)
      .where((eb) => eb('u.isActive', 'in', statuses));

    if (searchQuery) {
      basedQuery = basedQuery.where((eb) => eb.or([
        eb('u.name', 'ilike', `%${searchQuery}%`),
        eb('u.phone', 'ilike', `%${searchQuery}%`),
        eb('u.code', 'ilike', `%${searchQuery}%`),
      ]));
    }

    if (categoryIdsGroupByType.length > 0) {
      // Ensure users have all types of categories
      categoryIdsGroupByType.forEach((categoryIds) => {
        // Ensure users in the same category type are in categories
        basedQuery = basedQuery.where((eb) => eb.exists(
          eb.selectFrom('authServicesUsersCategories as uc')
            .whereRef('uc.userId', '=', 'u.id')
            .where((eb1) => eb1('uc.categoryId', 'in', categoryIds)),
        ));
      });
    }

    if (roleIds.length > 0) {
      basedQuery = basedQuery.where((eb) => eb.exists(
        eb.selectFrom('authServiceUsersRoles as ur')
          .whereRef('ur.userId', '=', 'u.id')
          .where((eb1) => eb1('ur.roleId', 'in', roleIds)),
      ));
    }

    if (staffIds && staffIds.length > 0) {
      basedQuery = basedQuery.where((eb) => eb('u.id', 'in', staffIds));
    }

    if (isPharmacist === true) {
      basedQuery = basedQuery.where((eb) => eb.exists(
        eb.selectFrom('authServicesUsersCategories as uc')
          .innerJoin('authServiceCategories as c', 'c.id', 'uc.categoryId')
          .whereRef('uc.userId', '=', 'u.id')
          .where('c.name', '=', 'Dược sĩ tư vấn'),
      ));
    }

    if (limit) {
      basedQuery = basedQuery.limit(limit);
    }

    if (offset) {
      basedQuery = basedQuery.offset(offset);
    }

    const countUserQuery = basedQuery.select((eb) => [
      eb.fn.count<bigint>('u.id').over().as('total'),
    ]);

    const getUserQuery = basedQuery
      .selectAll('u')
      .select((eb) => [
        // userCategories
        jsonArrayFrom(
          eb.selectFrom('authServicesUsersCategories as uc')
            .selectAll('uc')
            // category
            .select((eb1) => [
              jsonObjectFrom(
                eb1.selectFrom('authServiceCategories as c')
                  .selectAll('c')
                  .whereRef('c.id', '=', 'uc.categoryId')
                  .selectAll('c'),
              ).as('category'),
            ])
            .whereRef('uc.userId', '=', 'u.id'),
        ).$notNull().as('userCategories'),

        // userRoles
        jsonArrayFrom(
          eb.selectFrom('authServiceUsersRoles as ur')
            .select((eb2) => [
              // role
              jsonObjectFrom(
                eb2.selectFrom('authServiceRoles as r')
                  .selectAll('r')
                  .whereRef('r.id', '=', 'ur.roleId')
                  .selectAll('r'),
              ).as('role'),
            ])
            .whereRef('ur.userId', '=', 'u.id'),
        ).$notNull().as('userRoles'),
      ])
      .orderBy('u.isActive', 'desc')
      .orderBy('u.createdAt', 'desc');

    const users = await getUserQuery.execute();
    const countResult = await countUserQuery.executeTakeFirst();

    return {
      users,
      total: countResult ? countResult.total : 0,
    };
  }

  async findUserByPhone({
    phone,
    platformId,
    enrichPermission = false,
    statuses = [true],
  }: Repository.FindUserByPhone) {
    const query = this.prisma.kysely
      .selectFrom('authServiceUsers as u')
      .selectAll('u')
      .$if(enrichPermission, (qb) => qb.select((eb) => [
        // roles
        jsonArrayFrom(
          eb.selectFrom('authServiceUsersRoles as ur')
            .leftJoin('authServiceRoles as r', 'ur.roleId', 'r.id')
            .select(['r.name', 'r.id'])
            .distinctOn('r.id')
            .whereRef('ur.userId', '=', 'u.id')
            .where('r.isActive', '=', true)
            .where('r.platformId', '=', platformId),
        ).$notNull().as('roles'),

        // permissions
        jsonArrayFrom(
          eb.selectFrom('authServiceUsersRoles as ur')
            .leftJoin('authServiceRoles as r', 'ur.roleId', 'r.id')
            .leftJoin('authServiceRolesPermissions as rp', 'r.id', 'rp.roleId')
            .leftJoin('authServicePermissions as p', 'rp.permissionId', 'p.id')
            .select(['p.code', 'p.name'])
            .distinctOn('p.id')
            .whereRef('ur.userId', '=', 'u.id')
            .where('p.isActive', '=', true)
            .where('r.platformId', '=', platformId)
            .where('p.platformId', '=', platformId),
        ).$notNull().as('permissions'),
      ]))
      .where('u.phone', '=', phone)
      .where('u.platformId', '=', platformId)
      .where((eb) => eb('u.isActive', 'in', statuses));

    const result = await query.executeTakeFirst();
    if (!result) {
      return undefined;
    }

    return result;
  }

  async findByCode(code: string, platformId: number) {
    return this.prisma.authServiceUser.findFirst({
      where: {
        code,
        platformId,
        ...allRecordsCondition,
      },
    });
  }

  async findUserById(platformId: number, {
    id,
    enrichRole = false,
    statuses = [true],
  }: Repository.FindUserByIdParams) {
    let query = this.prisma.kysely
      .selectFrom('authServiceUsers as u')
      .select((eb) => [
        // userCategories
        jsonArrayFrom(
          eb.selectFrom('authServicesUsersCategories as uc')
            .select((eb1) => [
              eb1.ref('uc.categoryId').as('categoryId'),
              // category
              jsonObjectFrom(
                eb1.selectFrom('authServiceCategories as c')
                  .selectAll('c')
                  .whereRef('c.id', '=', 'uc.categoryId')
                  .selectAll('c'),
              ).as('category'),
            ])
            .whereRef('uc.userId', '=', 'u.id'),
        ).$notNull().as('userCategories'),
      ])
      .selectAll('u')
      .where('u.id', '=', id)
      .where('u.platformId', '=', platformId)
      .where((eb) => eb('u.isActive', 'in', statuses));

    if (enrichRole) {
      query = query.select((eb) => [
        // userRoles
        jsonArrayFrom(
          eb.selectFrom('authServiceUsersRoles as ur')
            .select((eb1) => [
              // role
              jsonObjectFrom(
                eb1.selectFrom('authServiceRoles as r')
                  .selectAll('r')
                  .whereRef('r.id', '=', 'ur.roleId')
                  .selectAll('r'),
              ).as('role'),
            ])
            .whereRef('ur.userId', '=', 'u.id'),
        ).as('userRoles'),
      ]);
    }

    return query.executeTakeFirst();
  }

  async findUserByName(platformId: number, name: string) {
    return this.prisma.authServiceUser.findFirst({
      where: {
        name,
        platformId,
        isActive: true,
      },
    });
  }

  async findStaffByIdWithTitle(platformId: number, staffIds: number[]) {
    return this.prisma.authServiceUser.findMany({
      where: {
        id: { in: staffIds },
        platformId,
        ...allRecordsCondition,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        legalName: true,
        avatarUrl: true,
        prescriptionInterconnectCode: true,
        prescriptionInterconnectPassword: true,
        userCategories: {
          select: {
            categoryId: true,
            category: {
              select: {
                name: true,
                categoryType: true,
              },
            },
          },
          where: {
            category: {
              OR: [
                { isActive: true },
                { isActive: false },
              ],
              platformId,
              categoryType: CategoryType.title,
            },
          },
        },
      },
    });
  }

  async getStaffByTitleIds(platformId: number, titleIds: number[]) {
    return this.prisma.authServiceUser.findMany({
      where: {
        platformId,
        isActive: true,
        userCategories: {
          some: {
            categoryId: { in: titleIds },
          },
        },
      },
      select: {
        id: true,
        name: true,
        phone: true,
      },
    });
  }

  async updateUser(id: number, updateUserData: Prisma.AuthServiceUserUpdateInput) {
    return this.prisma.authServiceUser.update({
      where: { id },
      data: updateUserData,
    });
  }

  async checkUsersExistence(platformId: number, userIds: number[]) {
    const users = await this.prisma.kysely
      .selectFrom('authServiceUsers as user')
      .select('id')
      .where('user.id', 'in', userIds)
      .where('user.platformId', '=', platformId)
      .execute();

    return users.length === userIds.length;
  }

  async softDelete(id: number) {
    return this.prisma.authServiceUser.delete({ where: { id } });
  }

  async updatePassword(id: number, newPassword: string) {
    return this.prisma.authServiceUser.update({
      where: { id },
      data: { password: newPassword },
    });
  }
}
