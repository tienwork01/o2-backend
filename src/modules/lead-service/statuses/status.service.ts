import { Injectable } from '@nestjs/common';
import { StatusRepository } from './status.repository';

@Injectable()
export class StatusService {
  constructor(private readonly statusRepository: StatusRepository) { }

  async getStatusTransitions(platformId: number) {
    return this.statusRepository.getStatusTransitions(platformId);
  }

  async getStatusesForUpdate(platformId: number, statusId: number) {
    const [nextTransitions, previousTransitions] = await Promise.all([
      this.statusRepository.getNextTransitionsByStatusId(platformId, statusId),
      this.statusRepository.getPreviousTransitionsByStatusId(platformId, statusId),
    ]);

    const nextStatuses = nextTransitions.map((transition) => ({
      id: transition.toStatus.id,
      name: transition.toStatus.name,
      color: transition.toStatus.color,
      direction: 'next' as const,
    }));

    const previousStatuses = previousTransitions.map((transition) => ({
      id: transition.fromStatus.id,
      name: transition.fromStatus.name,
      color: transition.fromStatus.color,
      direction: 'previous' as const,
    }));

    return [...nextStatuses, ...previousStatuses];
  }
}
