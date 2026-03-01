import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';

@Injectable()
export class StatusRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async getStatusTransitions(platformId: number) {
    return this.prisma.leadServiceStatusWorkflowTransition.findMany({
      where: {
        isActive: true,
        workflow: {
          platformId,
        },
      },
      include: {
        fromStatus: {
          include: {
            title: true,
          },
        },
        toStatus: {
          include: {
            title: true,
          },
        },
      },
    });
  }

  async findById(id: number) {
    return this.prisma.leadServiceStatus.findUnique({
      where: { id },
    });
  }

  async getInitialStatuses(platformId: number) {
    return this.prisma.kysely
      .selectFrom('leadServiceStatusWorkflowTransitions as fromTransition')
      .innerJoin('leadServiceStatusWorkflows as workflow', 'fromTransition.workflowId', 'workflow.id')
      .leftJoin('leadServiceStatusWorkflowTransitions as toTransition', (join) =>
        join
          .onRef('fromTransition.fromStatusId', '=', 'toTransition.toStatusId')
          .onRef('toTransition.workflowId', '=', 'workflow.id')
          .on('toTransition.isActive', '=', true))
      .innerJoin('leadServiceStatuses as status', 'fromTransition.fromStatusId', 'status.id')
      .select([
        'status.id as statusId',
        'status.name as statusName',
      ])
      .where('workflow.platformId', '=', platformId)
      .where('workflow.isActive', '=', true)
      .where('fromTransition.isActive', '=', true)
      .where('toTransition.toStatusId', 'is', null)
      .groupBy(['status.id', 'status.name'])
      .execute();
  }

  async getFinalStatuses(platformId: number) {
    return this.prisma.kysely
      .selectFrom('leadServiceStatusWorkflowTransitions as toTransition')
      .innerJoin('leadServiceStatusWorkflows as workflow', 'toTransition.workflowId', 'workflow.id')
      .leftJoin('leadServiceStatusWorkflowTransitions as fromTransition', (join) =>
        join
          .onRef('toTransition.toStatusId', '=', 'fromTransition.fromStatusId')
          .onRef('fromTransition.workflowId', '=', 'workflow.id')
          .on('fromTransition.isActive', '=', true))
      .innerJoin('leadServiceStatuses as status', 'toTransition.toStatusId', 'status.id')
      .select([
        'status.id as statusId',
        'status.name as statusName',
      ])
      .where('workflow.platformId', '=', platformId)
      .where('workflow.isActive', '=', true)
      .where('toTransition.isActive', '=', true)
      .where('fromTransition.fromStatusId', 'is', null)
      .groupBy(['status.id', 'status.name'])
      .execute();
  }

  async getNextTransitionsByStatusId(platformId: number, statusId: number) {
    return this.prisma.leadServiceStatusWorkflowTransition.findMany({
      where: {
        platformId,
        fromStatusId: statusId,
      },
      include: {
        fromStatus: true,
        toStatus: true,
      },
    });
  }

  async getPreviousTransitionsByStatusId(platformId: number, statusId: number) {
    return this.prisma.leadServiceStatusWorkflowTransition.findMany({
      where: {
        platformId,
        toStatusId: statusId,
      },
      include: {
        fromStatus: true,
        toStatus: true,
      },
    });
  }

  async createStatusLog(data: Prisma.LeadServiceStatusLogUncheckedCreateInput) {
    return this.txHost.tx.leadServiceStatusLog.create({
      data,
    });
  }

  async getLeadStatusLogs(platformId: number, leadId: number) {
    return this.prisma.leadServiceStatusLog.findMany({
      where: {
        platformId,
        leadId,
      },
    });
  }

  async deleteStaffAssignment(platformId: number, leadId: number, statusId: number) {
    return this.txHost.tx.leadServiceStaffManagement.updateMany({
      where: {
        platformId,
        leadId,
        statusId,
      },
      data: {
        isActive: false,
      },
    });
  }

  async createStaffAssignment(data: Prisma.LeadServiceStaffManagementUncheckedCreateInput) {
    return this.txHost.tx.leadServiceStaffManagement.create({
      data,
    });
  }

  async getCurrentStaffAssignment(platformId: number, leadId: number, statusId: number) {
    return this.prisma.leadServiceStaffManagement.findFirst({
      where: {
        platformId,
        leadId,
        statusId,
        isActive: true,
      },
      orderBy: {
        id: 'desc',
      },
    });
  }
}
