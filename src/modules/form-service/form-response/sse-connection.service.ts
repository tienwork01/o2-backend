import { Injectable } from '@nestjs/common';
import { Response } from 'express';
import { PharmacistFormUpdateSseEventPayload } from './dto/sse-event.dto';
import { VisitRepository } from '@n-modules/clinic-service/visits/visit.repository';

@Injectable()
export class SseConnectionService {
  private connections = new Map<number, Set<Response>>();

  constructor(
    private readonly visitRepository: VisitRepository
  ) {
  }
  addConnection(visitId: number, res: Response): void {
    const visitConnections = this.ensureVisitSet(visitId);
    visitConnections.add(res);

    const cleanup = () => this.removeConnection(visitId, res);

    res.on('close', cleanup);
    res.on('error', cleanup);

    this.writeEvent(res, 'connected', {
      message: 'SSE connection established',
    });
  }

  removeConnection(visitId: number, res: Response): void {
    const visitConnections = this.connections.get(visitId);
    if (!visitConnections) return;

    visitConnections.delete(res);

    if (visitConnections.size === 0) {
      this.connections.delete(visitId);
    }
  }

  async sendEvent(visitId: number, data: PharmacistFormUpdateSseEventPayload) {
    const visit = await this.visitRepository.findByPlatformIdAndId(data.platformId, visitId);
    if (!visit) {
      return;
    }
    const visitConnections = this.connections.get(visit.customerId);
    if (!visitConnections || visitConnections.size === 0) return;

    const event = {
      ...data,
      timestamp: data.timestamp ?? new Date(),
    };

    const deadResponses: Response[] = [];

    visitConnections.forEach((res) => {
      if (!this.isWritable(res)) {
        deadResponses.push(res);
        return;
      }

      try {
        this.writeEvent(res, 'pharmacistFormUpdate', event);
      } catch {
        deadResponses.push(res);
      }
    });

    deadResponses.forEach((res) => this.removeConnection(visitId, res));
  }

  private ensureVisitSet(visitId: number): Set<Response> {
    let set = this.connections.get(visitId);
    if (!set) {
      set = new Set<Response>();
      this.connections.set(visitId, set);
    }
    return set;
  }

  private isWritable(res: Response): boolean {
    return res && !res.destroyed && res.writable && !res.writableEnded;
  }

  private writeEvent(res: Response, event: string, data: any): void {
    if (!this.isWritable(res)) return;

    const payload = this.buildEvent(event, data);
    res.write(payload);
  }

  private buildEvent(event: string, data: any): string {
    return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  }

  getConnectionCount(visitId: number): number {
    return this.connections.get(visitId)?.size ?? 0;
  }
}
