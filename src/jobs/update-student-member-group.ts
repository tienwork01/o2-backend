import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable } from '@nestjs/common';
import { logger } from '@n-utils';
import { PrismaService } from '../database/prisma/prisma.service';

@Injectable()
export class UpdateStudentMemberGroup {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(private readonly prisma: PrismaService) { }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)

  async handleCron() {
    await this.updateMemberGroup();
  }

  private async updateMemberGroup() {
    // Get today's date in ISO format
    const today = new Date().toISOString();
    const defaultGroup = await this.prisma.cateServiceCategory.findFirst({
      where: {
        categoryType: 'customer_group',
        isDefault: true,
      },
    });
    try {
      const result = await this.prisma.customerServiceCustomer.updateMany({
        data: {
          groupId: defaultGroup?.id,
        },
        where: {
          studentDueDate: { lt: today },
          group: {
            name: 'Học sinh/ Sinh viên',
          },
        },
      });
      this.logger.info(`Updated ${result.count} customers to the default group.`);
    } catch (error) {
      this.logger.error('Error updating customer group', error);
    }
  }
}
