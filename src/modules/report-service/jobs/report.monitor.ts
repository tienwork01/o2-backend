import { Injectable } from '@nestjs/common';
import { ReportServiceLog, ReportServiceLogStatus } from '@prisma/client';
import { PrismaService } from '@n-database/prisma/prisma.service';
import moment from 'moment-timezone';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { logger } from '@n-utils';

@Injectable()
export class ReportMonitor {
  private readonly logger = logger({
    infoFile: 'report-monitor-info.log',
    errorFile: 'report-monitor-error.log',
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventTrackerService: EventTrackerService,
  ) { }

  async createLog(params: {
    type: string;
    start: Date;
    end?: Date;
    status: ReportServiceLogStatus;
    message?: any;
    queryParams?: any;
  }): Promise<ReportServiceLog | null> {
    try {
      const result: ReportServiceLog = await this.prisma.reportServiceLog.create({
        data: {
          platformId: 1,
          type: params.type,
          start: params.start,
          end: params.end,
          status: params.status,
          message: params.message,
          params: params.queryParams,
        },
      });

      return result;
    } catch (error) {
      this.logger.error(`Failed to log report execution: ${error.message}`, error.stack);
      return null;
    }
  }

  // Update log with end, status, message, params
  async updateLog(params: {
    id: number;
    end: Date;
    status: ReportServiceLogStatus;
    message?: any;
    params?: any;
    executionTime?: number;
  }) {
    await this.prisma.reportServiceLog.update({
      where: { id: params.id },
      data: {
        end: params.end,
        status: params.status,
        message: params.message,
        params: params.params,
        executionTime: params.executionTime,
      },
    });
  }

  getCurrentTime() {
    return moment().tz('Asia/Bangkok').toDate();
  }

  // Write a function observe function job, params is callback function of job
  async observeJob(params: {
    callback: (...args: any[]) => Promise<void>;
    queryParams: any;
  }) {
    // Get name of callback function
    const name = params.callback.toString();
    const startTime = this.getCurrentTime();
    // Add params of callback function
    const result = await this.createLog({
      type: name,
      start: startTime,
      status: ReportServiceLogStatus.RUNNING,
      queryParams: params.queryParams,
    });

    try {
      await params.callback();
      const endTime = this.getCurrentTime();
      const executionTime = moment(endTime).diff(moment(startTime), 'seconds');
      await this.updateLog({
        id: result.id,
        end: endTime,
        status: ReportServiceLogStatus.SUCCESS,
        executionTime,
      });
    } catch (error) {
      await this.updateLog({
        id: result.id,
        end: this.getCurrentTime(),
        status: ReportServiceLogStatus.FAILED,
        message: error?.message,
      });
      const endTime = this.getCurrentTime();
      const executionTime = moment(endTime).diff(moment(startTime), 'seconds');
      this.eventTrackerService.sendReportErrorToLark({
        id: result.id,
        type: name,
        params: params.queryParams,
        message: error?.message,
        start: result.start,
        end: endTime,
        status: ReportServiceLogStatus.FAILED,
        // Execution time is the difference between start and end time
        executionTime,
      }).catch((err) => {
        this.logger.error(err);
      });
    }
  }

  async getLastSuccessfulRun(type: string): Promise<Date | null> {
    try {
      const lastRun = await this.prisma.reportServiceLog.findFirst({
        where: {
          type,
          status: ReportServiceLogStatus.SUCCESS,
        },
        orderBy: {
          end: 'desc',
        },
      });

      return lastRun?.end || null;
    } catch (error) {
      this.logger.error(`Failed to get last successful run: ${error.message}`, error.stack);
      return null;
    }
  }

  async getFailedReports(startDate: Date, endDate: Date) {
    try {
      const reports = await this.prisma.reportServiceLog.findMany({
        where: {
          status: ReportServiceLogStatus.FAILED,
          start: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: {
          start: 'desc',
        },
      });
      return reports;
    } catch (error) {
      this.logger.error(`Failed to get failed reports: ${error.message}`, error.stack);
      return [];
    }
  }

  async cleanupOldLogs(retentionDays: number = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    try {
      await this.prisma.reportServiceLog.deleteMany({
        where: {
          createdAt: {
            lt: cutoffDate,
          },
        },
      });
    } catch (error) {
      this.logger.error(`Failed to cleanup old logs: ${error.message}`, error.stack);
    }
  }
}
