import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Repository } from './dto/event-tracker.repository.dto';

@Injectable()
export class EventTrackerRepository {
  constructor(private readonly prisma: PrismaService) { }

  createProblemEvent(params: Repository.CreateProblemEventParams): Promise<Repository.ProblemEvent> {
    return this.prisma.eventTrackerServiceProblemEvent.create({
      data: {
        eventObjectKey: params.eventObjectKey,
        eventObjectType: params.eventObjectType,
        eventType: params.eventType,
        message: params.message,
        fromService: params.fromService,
        platformId: params.platformId,
        traceId: params.traceId,
        status: params.status,
        userId: params?.userId || null,
        userName: params?.userName || null,
      },
    });
  }

  async getProblems({
    platformId,
    page = 1,
    pageSize = 10,
    status,
  }: Repository.GetProblemsEventParams): Promise<Repository.GetProblemsEventResult> {
    const take = pageSize;
    const skip = (page - 1) * pageSize;

    const basedQuery = this.prisma.kysely
      .selectFrom('eventTrackerServiceProblemEvents as events')
      .selectAll()
      .where('events.platformId', '=', platformId)
      .$if(status !== undefined, (eb) => eb.where('events.status', '=', status))
      .orderBy('events.createdAt', 'desc')
      .limit(take)
      .offset(skip);

    const countUserQuery = await basedQuery.select((eb) => [
      eb.fn.count<bigint>('events.id').over().as('total'),
    ]).executeTakeFirst();

    const events = await basedQuery.execute();

    return {
      page,
      pageSize,
      total: countUserQuery ? Number(countUserQuery.total) : 0,
      items: events,
    };
  }

  updateProblem({ id, platformId, status }: Repository.UpdateProblemData): Promise<Repository.ProblemEvent> {
    if (!status) {
      return this.prisma.eventTrackerServiceProblemEvent.findUnique({
        where: {
          id,
          platformId,
        },
      });
    }

    return this.prisma.eventTrackerServiceProblemEvent.update({
      where: {
        id,
        platformId,
      },
      data: {
        status,
      },
    });
  }
}
