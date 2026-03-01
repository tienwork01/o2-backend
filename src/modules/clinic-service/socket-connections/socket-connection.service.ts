import { Injectable } from '@nestjs/common';
import { BaseWsException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { VisitMovementStatus } from '@prisma/client';
import { VisitRepository } from '../visits/visit.repository';
import { QueueStaffRepository } from '../queue-staffs/queue-staff.repository';
import { QueueRepository } from '../queues/queue.repository';
import { CreateSocketConnectionParams } from './dto/create-socket-connection.dto';
import { SocketConnectionRepository } from './socket-connection.repository';
import { MoveVisitParams } from './dto/move-visit.dto';
import { VisitMovementRepository } from '../visit-movements/visit-movement.repository';

const VISIT_ACTIONS = {
  CHANGE_QUEUE: {
    ACTION: (oldQueueName: string, newQueueName: string) => `(${oldQueueName} -> ${newQueueName})`,
    ACTION_DETAIL: (creatorName: string) => `Người chuyển: ${creatorName}`,
  },
};

@Injectable()
export class SocketConnectionService {
  constructor(
    private readonly socketConnectionRepository: SocketConnectionRepository,
    private readonly queueStaffRepository: QueueStaffRepository,
    private readonly visitMovementRepository: VisitMovementRepository,
    private readonly visitRepository: VisitRepository,
    private readonly queueRepository: QueueRepository,
  ) { }

  async addSocketConnection(data: CreateSocketConnectionParams) {
    const {
      staffId, socketId, platformId,
    } = data;
    return this.socketConnectionRepository.create({
      socketId,
      staffId,
      platformId,
    });
  }

  async removeSocketConnection(socketId: string) {
    await this.socketConnectionRepository.delete(socketId);
  }

  async getStaffQueues(platformId: number, staffId: number, branchId: number) {
    return this.queueStaffRepository.getByStaffId(platformId, staffId, branchId, true);
  }

  async getQueueForCoordinator(platformId: number, branchId) {
    return this.queueRepository.findQueueByBranchForCoordinator(platformId, branchId);
  }

  async getDefaultQueue(platformId: number, branchId: number) {
    return this.queueRepository.getDefaultQueue(platformId, branchId);
  }

  async moveVisit(creatorUser: {
    platformId: number;
    name: string;
  }, dto: MoveVisitParams) {
    const { platformId, name: creatorName } = creatorUser;
    const { toQueueId, visitId, ...staffInfo } = dto;
    const queue = await this.queueRepository.getById(creatorUser.platformId, toQueueId);
    if (!queue) {
      throw new BaseWsException(Errors.CLINIC.QUEUE_NOT_FOUND);
    }

    const oldVisitMovement = await this.visitMovementRepository.getOneByVisitId(platformId, visitId);
    if (!oldVisitMovement) {
      throw new BaseWsException(Errors.CLINIC.VISIT_MOVEMENT_NOT_FOUND);
    }

    if (oldVisitMovement.status === VisitMovementStatus.SERVING) {
      await this.visitMovementRepository.updateStatus(platformId, oldVisitMovement.id, {
        status: VisitMovementStatus.SERVED,
        end: new Date(),
      });
    }

    const newVisitMovement = await this.visitMovementRepository.create({
      platformId,
      visitId: oldVisitMovement.visitId,
      queueId: toQueueId,
      ...staffInfo,
      assignedStaffAt: staffInfo.servedStaffId ? new Date() : null,
    });

    await this.socketConnectionRepository.createVisitMovementHistory({
      platformId,
      visitId: oldVisitMovement.visitId,
      action: VISIT_ACTIONS.CHANGE_QUEUE.ACTION(oldVisitMovement.queue.name, queue.name),
      actionDetail: VISIT_ACTIONS.CHANGE_QUEUE.ACTION_DETAIL(creatorName),
    });

    if (oldVisitMovement.queue.branchId !== newVisitMovement.queue.branchId) {
      await this.visitRepository.deleteRequestedStaff(platformId, oldVisitMovement.visitId);
      newVisitMovement.visit.requestedStaffs = null;
    }

    return {
      newVisitMovement,
      oldVisitMovement,
    };
  }
}
