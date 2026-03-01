import { logger } from '@n-utils';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { EVENT_TRACKER_SERVICE_QUEUE, QUEUE_JOB_TYPES } from '../common/constant';
import { LarkService } from '../lark/lark.service';
import { Repository } from './dto/event-tracker.repository.dto';
import { Service } from './dto/event-tracker.service.dto';
import { EventTrackerRepository } from './event-tracker.repository';

interface ReportError {
  id: number;
  type: string;
  params: any;
  message: string;
  start: Date;
  end: Date;
  status: string;
  executionTime: number;
}

@Injectable()
export class EventTrackerService {
  private readonly defaultAssignees: string[];

  private readonly logger = logger({
    infoFile: 'ets-info.log',
    errorFile: 'ets-error.log',
  });

  constructor(
    private readonly larkService: LarkService,
    private readonly eventTrackerRepository: EventTrackerRepository,
    @InjectQueue(EVENT_TRACKER_SERVICE_QUEUE) private queue: Queue,
    private readonly configService: ConfigService,
  ) {
    this.defaultAssignees = this.configService.get('lark.defaultAssignees');
  }

  async receiveProblemEvent(params: Service.ReceiveProblemParams): Promise<Service.ProblemEvent> {
    const problemEvent = await this.eventTrackerRepository.createProblemEvent({
      eventObjectKey: params.eventObjectKey,
      eventObjectType: params.eventObjectType || 'ORDER',
      eventType: params.eventType,
      message: params.message,
      fromService: params.fromService,
      platformId: params.platformId,
      traceId: params.traceId,
      status: 'UNRESOLVED',
      userId: params.userId,
      userName: params.userName,
    });

    // await this.notifyNewProblemEvent(problemEvent);

    return problemEvent;
  }

  async getProblems(params: Service.GetProblemsParams): Promise<Service.GetProblemsResult> {
    const result = await this.eventTrackerRepository.getProblems({
      platformId: params.platformId,
      status: params.status,
    });

    return {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      items: result.items,
    };
  }

  async updateProblem(params: Service.UpdateProblemParams): Promise<Service.UpdateProblemResult> {
    const problem = await this.eventTrackerRepository.updateProblem({
      id: params.id,
      platformId: params.platformId,
      status: params.status,
    });

    return problem;
  }

  private async notifyNewProblemEvent(problemEvent: Repository.ProblemEvent) {
    await this.queue.add(EVENT_TRACKER_SERVICE_QUEUE, {
      type: QUEUE_JOB_TYPES.NOTIFY_NEW_PROBLEM_EVENT,
      payload: {
        problemEvent,
      },
    });
  }

  async sendProblemEventToMonitorModules(problemEvent: Repository.ProblemEvent) {
    try {
      await Promise.all([
        this.sendProblemEventToLark(problemEvent),
      ]);
    } catch (error) {
      this.logger.error('Failed to send problem event to monitor modules', error);
    }
  }

  private async sendProblemEventToLark(problemEvent: Repository.ProblemEvent) {
    try {
      const getChannelsResponse = await this.larkService.getChannels({
        params: {
          page_size: 100,
        },
      });

      if (!getChannelsResponse?.data?.items || getChannelsResponse.data.items.length === 0) {
        this.logger.warn('No Lark channels found to send problem event notification');
        return;
      }

      await Promise.all(getChannelsResponse.data.items.map(async (channel) => {
        try {
          this.logger.info(`Sending problem event to channel ${channel.chat_id}`);

          await this.larkService.sendMessage({
            data: {
              receive_id: channel.chat_id,
              content: JSON.stringify({
                header: {
                  template: 'red',
                  title: {
                    tag: 'plain_text',
                    content: `${problemEvent.fromService} Error`,
                  },
                },
                elements: [
                  {
                    tag: 'markdown',
                    content:
                      // eslint-disable-next-line prefer-template
                      `**Event ID**: ${problemEvent.id}\n` +
                      // `**Document ID**: ${problemEvent.eventObjectKey}\n` +
                      (problemEvent?.userId || problemEvent?.userName ? `**User**: ${problemEvent?.userName} (${problemEvent?.userId})\n` : '') +
                      (problemEvent.traceId ? `**Trace ID**: ${problemEvent.traceId ?? ''}\n` : ''),
                  },
                  {
                    tag: 'hr',
                  },
                  {
                    tag: 'markdown',
                    content: `\`\`\`JSON\n${problemEvent.message}\n\`\`\``,
                  },
                ],
              }),
              msg_type: 'interactive',
            },
            params: {
              receive_id_type: 'chat_id',
            },
          });

          this.logger.info(`Sent problem event to channel ${channel.chat_id}`);
        } catch (error) {
          this.logger.error(`Failed to send problem event to channel ${channel.chat_id}: ${error.message}`, error.stack);
        }
      }));
    } catch (error) {
      this.logger.error(`Failed to send problem event to Lark: ${error.message}`, error.stack);
      throw error;
    }
  }

  async sendReportErrorToLark(params: ReportError) {
    try {
      const getChannelsResponse = await this.larkService.getChannels({
        params: {
          page_size: 100,
        },
      });

      if (!getChannelsResponse?.data?.items || getChannelsResponse.data.items.length === 0) {
        this.logger.warn('No Lark channels found to send report error notification');
        return;
      }

      await Promise.all(getChannelsResponse.data.items.map(async (channel) => {
        try {
          this.logger.info(`Sending report error to channel ${channel.chat_id}`);

          await this.larkService.sendMessage({
            data: {
              receive_id: channel.chat_id,
              content: JSON.stringify({
                header: {
                  template: 'red',
                  title: {
                    tag: 'plain_text',
                    content: params.type,
                  },
                },
                elements: [
                  {
                    tag: 'markdown',
                    content:
                      // eslint-disable-next-line prefer-template
                      `**Report Error ID**: ${params.id}\n\n` +
                      // `**Document ID**: ${problemEvent.eventObjectKey}\n\n` +
                      `**Report Error Function**: ${params.type}\n\n` +
                      `**Report Error Params**: ${JSON.stringify(params.params)}\n\n` +
                      `**Report Error Start**: ${params.start}\n\n` +
                      `**Report Error End**: ${params.end}\n\n` +
                      `**Report Error Execution Time**: ${params.executionTime}s\n\n` +
                      `**Report Error Status**: ${params.status}\n\n`,
                  },
                  {
                    tag: 'hr',
                  },
                  {
                    tag: 'markdown',
                    content: `\`\`\`JSON\n${params.message}\n\`\`\``,
                  },
                ],
              }),
              msg_type: 'interactive',
            },
            params: {
              receive_id_type: 'chat_id',
            },
          });

          this.logger.info(`Sent report error to channel ${channel.chat_id}`);
        } catch (error) {
          this.logger.error(`Failed to send report error to channel ${channel.chat_id}: ${error.message}`, error.stack);
        }
      }));
    } catch (error) {
      this.logger.error(`Failed to send report error to Lark: ${error.message}`, error.stack);
      throw error;
    }
  }
}
