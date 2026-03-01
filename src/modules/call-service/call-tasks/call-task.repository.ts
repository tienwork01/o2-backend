import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { CallType, Prisma } from '@prisma/client';
import { sql } from 'kysely';
import { jsonObjectFrom } from 'kysely/helpers/postgres';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PaginationParamsDto } from '@n-dtos';
import { FilterCallTaskParams } from './dto/filter-call-task.dto';

@Injectable()
export class CallTaskRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  // Foreach 10p, refresh materialized view mv_call_logs_stats using crontab
  @Cron(CronExpression.EVERY_2_HOURS)
  async refreshMaterializedView() {
    await this.prismaService.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_call_logs_stats`;
  }

  private queryFilter(platformId: number, filter: FilterCallTaskParams, isExport: boolean = false) {
    const {
      status, search, types, branchIds, resultIds, picIds, start, end, callTimeStart, callTimeEnd, userId, customerId,
    } = filter;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;

    return prisma.kysely.selectFrom('callServiceCallTasks as callTasks')
      .leftJoin('callServiceCategories as branch', 'callTasks.branchId', 'branch.id')
      .where('callTasks.platformId', '=', platformId)
      .where('callTasks.isActive', '=', true)
      .$if(!!search, (qb) => qb.where((subqb) => subqb.or([
        subqb.eb('callTasks.customerName', 'ilike', `%${filter.search}%`),
        subqb.eb('callTasks.customerPhone', 'ilike', `%${filter.search}%`),
        ...(!Number.isNaN(Number(search)) ? [subqb.eb('callTasks.customerId', '=', Number(search))] : []),
      ])))
      .$if(!!branchIds && branchIds.length > 0, (qb) => qb.where('callTasks.branchId', 'in', branchIds))
      .$if(!!picIds && picIds.length > 0, (qb) => qb.where('callTasks.picId', 'in', picIds))
      .$if(!!types && types.length > 0, (qb) => qb.where(sql`cast(call_tasks.type as text)`, 'in', types))
      .$if(!!resultIds && resultIds.length > 0, (qb) => qb.where((eb) =>
        eb.exists(
          eb.selectFrom('callServiceCallLogs as subCallLogs')
            .whereRef('subCallLogs.taskId', '=', 'callTasks.id')
            .where(sql<string>`CAST(sub_call_logs.type AS TEXT)`, '=', CallType.OUTGOING)
            .where('subCallLogs.resultId', 'in', resultIds),
        )))
      .$if(!!status, (qb) => qb.where((eb) =>
        eb.exists(
          eb.selectFrom('callServiceCallLogs as subCallLogs')
            .whereRef('subCallLogs.taskId', '=', 'callTasks.id')
            .where(sql<string>`CAST(sub_call_logs.type AS TEXT)`, '=', CallType.OUTGOING)
            .where(sql<string>`CAST(sub_call_logs.status AS TEXT)`, '=', status),
        )))
      .$if(!!start, (qb) => qb.where('callTasks.deadline', '>=', start))
      .$if(!!end, (qb) => qb.where('callTasks.deadline', '<=', end))
      .$if(!!callTimeStart, (qb) => qb.where((eb) =>
        eb.exists(
          eb.selectFrom('callServiceCallLogs as recentCallLog')
            .whereRef('recentCallLog.taskId', '=', 'callTasks.id')
            .where(sql<string>`CAST(recent_call_log.type AS TEXT)`, '=', CallType.OUTGOING)
            .orderBy('recentCallLog.id', 'desc')
            .where('recentCallLog.createdAt', '>=', callTimeStart),
        )))
      .$if(!!callTimeEnd, (qb) => qb.where((eb) =>
        eb.exists(
          eb.selectFrom('callServiceCallLogs as recentCallLog')
            .whereRef('recentCallLog.taskId', '=', 'callTasks.id')
            .where(sql<string>`CAST(recent_call_log.type AS TEXT)`, '=', CallType.OUTGOING)
            .orderBy('recentCallLog.id', 'desc')
            .where('recentCallLog.createdAt', '<=', callTimeEnd),
        )))
      .$if(!!userId, (qb) => qb.where('callTasks.picId', '=', userId))
      .$if(!!customerId, (qb) => qb.where('callTasks.customerId', '=', customerId));
  }

  async create(data: Prisma.CallServiceCallTaskCreateInput) {
    return this.prismaService.callServiceCallTask.create({
      data,
      include: {
        branch: true,
      },
    });
  }

  async update(platformId: number, id: number, data: Prisma.CallServiceCallTaskUpdateInput) {
    return this.prismaService.callServiceCallTask.update({
      where: { platformId, id },
      data,
      include: {
        branch: true,
        callLogs: {
          include: {
            result: true,
          },
          where: {
            type: CallType.OUTGOING,
          },
          orderBy: { id: 'desc' },
        },
      },
    });
  }

  async findAll(platformId: number, filter: FilterCallTaskParams) {
    const { page, pageSize } = filter;
    return this.queryFilter(platformId, filter)
      .selectAll('callTasks')
      .leftJoin(
        'mvCallLogsStats as logStats',
        (join) => join
          .onRef('logStats.taskId', '=', 'callTasks.id'),
      )
      .select((eb) => [
        'branch.name as branchName',
        'callTasks.customerPhone as customerPhone',
        'logStats.count as callLogsCount',
        jsonObjectFrom(
          eb.selectFrom('callServiceCallLogs as callLogs')
            .leftJoin('callServiceCallResults as result', 'result.id', 'callLogs.resultId')
            .selectAll('callLogs')
            .select(['result.color as resultColor', 'result.name as resultName'])
            .where(sql<string>`CAST(call_logs.type AS TEXT)`, '=', CallType.OUTGOING)
            .whereRef('callLogs.taskId', '=', 'callTasks.id')
            .orderBy('callLogs.id', 'desc')
            .limit(1),
        ).as('callLog'),
      ])
      .where('callTasks.isActive', '=', true)
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      // Sort
      .orderBy('callTasks.id', 'desc')
      .execute();
  }

  async count(platformId: number, filter: FilterCallTaskParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('callTasks.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findOne(platformId: number, id: number, include?: Prisma.CallServiceCallTaskInclude) {
    return this.prismaService.callServiceCallTask.findFirst({
      where: { platformId, id },
      include,
    });
  }

  async findByIds(platformId: number, ids: number[]) {
    return this.prismaService.callServiceCallTask.findMany({
      where: { platformId, id: { in: ids } },
    });
  }

  async export(platformId: number, filter: FilterCallTaskParams, limit: number, offset: number) {
    return this.queryFilter(platformId, filter, true)
      .selectAll('callTasks')
      .select((eb) => [
        'branch.name as branchName',
        'callTasks.customerPhone as customerPhone',
        jsonObjectFrom(
          eb.selectFrom('callServiceCallLogs as callLogs')
            .leftJoin('callServiceCallResults as result', 'result.id', 'callLogs.resultId')
            .selectAll('callLogs')
            .select(['result.color as resultColor', 'result.name as resultName'])
            .where(sql<string>`CAST(call_logs.type AS TEXT)`, '=', CallType.OUTGOING)
            .whereRef('callLogs.taskId', '=', 'callTasks.id')
            .orderBy('callLogs.id', 'desc')
            .limit(1),
        ).as('callLog'),
      ])
      // Sort
      .orderBy('callTasks.id', 'desc')
      // Pagination
      .limit(limit)
      .offset(offset)
      .execute();
  }

  async findByCustomerId(platformId: number, customerId: number, filter: PaginationParamsDto) {
    const { page, pageSize } = filter;

    return this.queryFilter(platformId, filter)
      .selectAll('callTasks')
      .leftJoin(
        'mvCallLogsStats as logStats',
        (join) => join
          .onRef('logStats.taskId', '=', 'callTasks.id'),
      )
      .select((eb) => [
        'branch.name as branchName',
        'callTasks.customerPhone as customerPhone',
        'logStats.count as callLogsCount',
        jsonObjectFrom(
          eb.selectFrom('callServiceCallLogs as callLogs')
            .leftJoin('callServiceCallResults as result', 'result.id', 'callLogs.resultId')
            .selectAll('callLogs')
            .select(['result.color as resultColor', 'result.name as resultName'])
            .where(sql<string>`CAST(call_logs.type AS TEXT)`, '=', CallType.OUTGOING)
            .whereRef('callLogs.taskId', '=', 'callTasks.id')
            .orderBy('callLogs.id', 'desc')
            .limit(1),
        ).as('callLog'),
      ])
      .where('callTasks.customerId', '=', customerId)
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      .orderBy('callTasks.createdAt', 'desc')
      .execute();
  }
}
