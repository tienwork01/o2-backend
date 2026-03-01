import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { FilterCustomerFollowDto } from './dto/filter-customer-follow.dto';
import { CheckCustomerFollowDto } from './dto/check-customer-follow.dto';
import { UpdateCustomerFollowNoteDto } from './dto/update-customer-follow-note.dto';

@Injectable()
export class CustomerFollowRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  queryFilter(platformId: number, filter: FilterCustomerFollowDto, staffId: number) {
    return this.prismaService.kysely.selectFrom('customerServiceFollowedCustomers as follow')
      .where('follow.platformId', '=', platformId)
      .where('follow.staffId', '=', staffId)
      .leftJoin('customerServiceCustomers as customer', 'follow.customerId', 'customer.id')
      .leftJoin('customerServiceUpcomingAppointments as upcoming', 'follow.customerId', 'upcoming.customerId')
      .where('follow.isActive', '=', true)
      .$if(!!filter.search, (qb) => qb.where((eb) => eb.or([
        eb('customer.name', 'ilike', `%${filter.search}%`),
        eb('customer.phone', 'ilike', `%${filter.search}%`),
        eb('customer.oldId', '=', Number(filter.search)),
        eb('customer.id', '=', Number(filter.search)),
      ])))
      .$if(
        !!filter.upcomingAppointmentFrom && !!filter.upcomingAppointmentTo,
        (qb) => qb.where('upcoming.date', '>=', filter.upcomingAppointmentFrom)
          .where('upcoming.date', '<=', filter.upcomingAppointmentTo),
      )
      .$if(
        !!filter.createdAtFrom && !!filter.createdAtTo,
        (qb) => qb.where('follow.createdAt', '>=', filter.createdAtFrom)
          .where('follow.createdAt', '<=', filter.createdAtTo),
      );
  }

  async getFollowedCustomersCount(platformId: number, filter: FilterCustomerFollowDto, staffId: number) {
    return this.queryFilter(platformId, filter, staffId)
      .select((eb) => [
        eb.fn.count('follow.id').as('total'),
      ])
      .executeTakeFirst();
  }

  async getFollowedCustomers(platformId: number, filter: FilterCustomerFollowDto, staffId: number) {
    return this.queryFilter(platformId, filter, staffId)
      .selectAll('follow')
      .select([
        'customer.name as customerName',
        'customer.phone as customerPhone',
        'customer.oldId as customerOldId',
        'upcoming.date as upcomingDate',
        'upcoming.shiftId as upcomingShiftId',
        'upcoming.shiftStart as upcomingShiftStart',
        'upcoming.shiftEnd as upcomingShiftEnd',
      ])
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      .orderBy('follow.createdAt', 'desc')
      .execute();
  }

  async getAllFollowedCustomers(platformId: number, staffId: number) {
    return this.prismaService.customerServiceFollowedCustomer.findMany({
      where: {
        platformId,
        staffId,
      },
    });
  }

  async checkFollowedCustomers(platformId: number, filter: CheckCustomerFollowDto, staffId: number) {
    return this.prismaService.customerServiceFollowedCustomer.findMany({
      where: {
        platformId,
        customerId: { in: filter.customerIds },
        staffId,
      },
    });
  }

  async followCustomer(platformId: number, customerId: number, staff: GetUserDto) {
    return this.prismaService.customerServiceFollowedCustomer.create({
      data: {
        platformId,
        customerId,
        staffId: staff.id,
        staffName: staff.name,
        staffPhone: staff.phone,
        staffAvatar: staff.avatarUrl,
        note: null,
        isActive: true,
      },
    });
  }

  async unfollowCustomer(id: number) {
    return this.prismaService.customerServiceFollowedCustomer.update({
      where: {
        id,
      },
      data: {
        isActive: false,
      },
    });
  }

  async getFollowedCustomer(platformId: number, customerId: number, staffId: number) {
    return this.prismaService.customerServiceFollowedCustomer.findFirst({
      where: {
        platformId,
        customerId,
        staffId,
        isActive: true,
      },
    });
  }

  async updateCustomerFollowNote(id: number, data: UpdateCustomerFollowNoteDto) {
    return this.prismaService.customerServiceFollowedCustomer.update({
      where: {
        id,
      },
      data: {
        note: data.note,
      },
    });
  }
}
