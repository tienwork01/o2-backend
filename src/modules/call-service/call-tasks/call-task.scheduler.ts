import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  CallTaskType,
  CreatorType,
  Prisma,
} from '@prisma/client';
import moment from 'moment-timezone';

import { QUEUE_NAME } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { logger } from '@n-utils';
import { InjectQueue } from '@nestjs/bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { PrismaService } from '@n-database/prisma/prisma.service';

type CustomerInfo = {
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  branch_id: number;
  last_visit_date?: string;
  appointment_date?: string;
  number_of_vip_uses?: number;
  appointment_status?: string;
  creator_id?: number;
  creator_name?: string;
  created_at?: string;
};

@Injectable()
export class CallTaskScheduler implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private timezone = TIMEZONE_VN;

  constructor(
    private readonly readPrismaService: PrismaReportService,
    private readonly writePrismaService: PrismaService,
    @InjectQueue(QUEUE_NAME.CREATE_CALL_TASK) private readonly callTaskQueue: Queue,
  ) { }

  async onModuleInit() {
    // await this.handleCronJob();
  }

  @Cron(CronExpression.EVERY_DAY_AT_2AM, {
    timeZone: TIMEZONE_VN,
  })
  async createAppointmentDate() {
    // Calling the two new methods sequentially with a delay
    await this.enqueueDeleteExistingAppointments();
    await this.enqueueCreateFollowUpAppointments();
    await this.enqueueRefreshMaterializedView();
  }

  async enqueueDeleteExistingAppointments() {
    await this.callTaskQueue.add('deleteExistingAppointments', {}, { delay: 0 });
  }

  async enqueueCreateFollowUpAppointments() {
    await this.callTaskQueue.add('createFollowUpAppointments', {}, { delay: 4 * 60 * 1000 });
  }


  async enqueueRefreshMaterializedView() {
    await this.callTaskQueue.add('refreshMaterializedView', {}, { delay: 8 * 60 * 1000 });
  }

  async createFollowUpAppointments() {
    await this.writePrismaService.$executeRaw`
    INSERT INTO clinic_service_follow_up_appointments (platform_id, customer_id, visit_id, visit_date, appointment_date, branch_id)
    SELECT 1 AS platform_id, customer_id, v.id AS visit_id, v.created_at AS visit_date,
           (ffr.metadata ->> 'value')::timestamptz AS appointment_date, v.branch_id
    FROM form_service_fields ff
    JOIN form_service_field_responses ffr ON ff.id = ffr.field_id
    JOIN form_service_form_responses fr ON fr.id = ffr.response_id
    JOIN clinic_service_visits v ON v.id::int = fr.reference_code::int
    WHERE ff.label = 'Hẹn ngày tái khám'
      AND v.is_active = true
      AND v.staff_id IS NOT NULL
      AND ffr.metadata ->> 'value' IS NOT NULL
      AND ffr.metadata ->> 'value' <> ''
      AND ffr.metadata ->> 'value' ~ '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\d{3})?(Z|[+-]\\d{2}:\\d{2})$'
      AND DATE(v.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') = (CURRENT_TIMESTAMP AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL '1 days')::date
  `;
  }

  async deleteExistingAppointments() {
    await this.writePrismaService.$executeRaw`
    DELETE FROM clinic_service_follow_up_appointments
    WHERE (visit_id, customer_id) IN (
      SELECT v.id AS visit_id, v.customer_id
      FROM form_service_fields ff
      JOIN form_service_field_responses ffr ON ff.id = ffr.field_id
      JOIN form_service_form_responses fr ON fr.id = ffr.response_id
      JOIN clinic_service_visits v ON v.id::int = fr.reference_code::int
      WHERE ff.label = 'Hẹn ngày tái khám'
      AND v.is_active = true
      AND v.staff_id IS NOT NULL
      AND ffr.metadata ->> 'value' IS NOT NULL
      AND ffr.metadata ->> 'value' <> ''
      AND ffr.metadata ->> 'value' ~ '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\d{3})?(Z|[+-]\\d{2}:\\d{2})$'
      AND (ffr.updated_at) >= (CURRENT_TIMESTAMP AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL '2 days')::date
    )
  `;
  }

  @Cron('30 02 * * *', {
    timeZone: TIMEZONE_VN,
  })
  async refreshMaterializedView() {
    await this.writePrismaService.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY vip_usages`;
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM, {
    timeZone: TIMEZONE_VN,
  })
  async handleCron() {
    const deadline = moment().tz(this.timezone).endOf('day').toDate();

    const jobs = [
      { name: 'newCustomerTelesales', data: { deadline } },
      { name: 'cancelNewCustomerAppointment', data: { deadline } },
      { name: 'newCustomerNoShow', data: { deadline } },
      { name: 'lateAndNoMedicine', data: { numberOfDays: '2 months', deadline } },
      { name: 'lateAndHasMedicine', data: { numberOfDays: '2 months', deadline } },
      { name: 'lateAndNoMedicine', data: { numberOfDays: '1 month', deadline } },
      { name: 'lateAndHasMedicine', data: { numberOfDays: '1 month', deadline } },
      { name: 'lateAndNoMedicine', data: { numberOfDays: '14 days', deadline } },
      { name: 'lateAndHasMedicine', data: { numberOfDays: '7 days', deadline } },
      { name: 'lateAndNoMedicine', data: { numberOfDays: '1 days', deadline } },
      { name: 'lateAndHasMedicine', data: { numberOfDays: '1 days', deadline } },
      { name: 'late', data: { deadline } },
      { name: 'reminderFollowUpCallHasMedicine', data: { deadline } },
      { name: 'reminderFollowUpCallNoMedicine', data: { deadline } },
      { name: 'vipCustomerAfter2Days', data: { deadline } },
      { name: 'newCustomerAfter1Day', data: { deadline } },
    ];

    for (const job of jobs) {
      const jobId = `${job.name}:${moment(deadline).tz(this.timezone).format('YYYY-MM-DD')}:${job.data.numberOfDays || ''}`;
      await this.callTaskQueue.add(job.name, job.data, { jobId });
      this.logger.info(`Enqueued job: ${jobId}`);
    }

    // Enqueue a 5AM check to ensure call tasks were generated for today
    const now = moment().tz(this.timezone);
    const fiveAm = moment().tz(this.timezone).hour(5).minute(0).second(0).millisecond(0);
    const delayMs = Math.max(0, fiveAm.diff(now));
    const checkJobId = `checkCallTasksForToday:${moment(deadline).tz(this.timezone).format('YYYY-MM-DD')}`;
    await this.callTaskQueue.add('checkCallTasksForToday', { deadline }, {
      jobId: checkJobId,
      delay: delayMs,
    });
    this.logger.info(`Enqueued job: ${checkJobId} with delay ${delayMs}ms`);

    this.logger.info('All call-task jobs enqueued successfully');
  }

  async handleCronJob() {
    const deadline = moment().tz(this.timezone).endOf('day').toDate();

    // Thực hiện các tác vụ cần thiết
    try {
      // Danh sách các phương thức cần thực thi
      const cronMethods = [
        // () => this.deleteByDeadline(deadline), // Không xoá
        () => this.newCustomerTelesales(deadline),
        () => this.cancelNewCustomerAppointment(deadline),
        () => this.newCustomerNoShow(deadline),
        () => this.lateAndNoMedicine('2 months', deadline),
        () => this.lateAndHasMedicine('2 months', deadline),
        () => this.lateAndNoMedicine('1 month', deadline),
        () => this.lateAndHasMedicine('1 month', deadline),
        () => this.lateAndNoMedicine('14 days', deadline),
        () => this.lateAndHasMedicine('7 days', deadline),
        () => this.lateAndNoMedicine('1 days', deadline),
        () => this.lateAndHasMedicine('1 days', deadline),
        () => this.late(deadline),
        () => this.reminderFollowUpCallHasMedicine(deadline),
        () => this.reminderFollowUpCallNoMedicine(deadline),
        // () => this.vipCustomerAfter2Days(deadline),
        // () => this.newCustomerAfter1Day(deadline),
      ];

      // Thực thi tuần tự các phương thức
      // eslint-disable-next-line no-restricted-syntax
      for (const method of cronMethods) {
        await method();
        this.logger.info(`Completed method: ${method.name}`);
      }

      this.logger.info('All cron methods completed successfully');
    } catch (error) {
      this.logger.error('Error in handleCron:', error);

    }
  }

  private async deleteByDeadline(deadline: Date, type?: CallTaskType) {
    const from = moment(deadline).tz(this.timezone).startOf('day').toDate();
    const to = moment(deadline).tz(this.timezone).endOf('day').toDate();
    const tasks = await this.writePrismaService.callServiceCallTask.deleteMany({
      where: {
        deadline: {
          gte: from,
          lte: to,
        },
        ...(type && { type }),
        creatorType: CreatorType.SYSTEM,
      },
    });
    this.logger.info(`Deleted ${tasks.count} call tasks with deadline ${moment(deadline).format('YYYY-MM-DD HH:mm:ss')}`);
  }

  public async newCustomerAfter1Day(deadline: Date) {
    try {
      const fromString = moment(deadline).tz(this.timezone).subtract(1, 'days').startOf('day')
        .toISOString();
      const toString = moment(deadline).tz(this.timezone).startOf('day').toISOString();
      // Tìm khách hàng mới
      const firstVisits = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        WITH first_checkups AS
          (SELECT csv.id,
                  csv.customer_id,
                  csv.created_at
          FROM clinic_service_visits csv
          WHERE 
            -- csv.checkup_count = 1 AND 
            csv.staff_id IS NOT NULL
            AND csv.created_at >= ${fromString}::timestamptz
            AND csv.created_at < ${toString}::timestamptz
            AND NOT EXISTS
              (SELECT 1
                FROM clinic_service_visits prev
                WHERE prev.customer_id = csv.customer_id
                  AND csv.staff_id IS NOT NULL
                  AND prev.is_active = TRUE
                  AND prev.created_at < ${fromString}::timestamptz))
        SELECT DISTINCT o.customer_id,
                o.customer_name,
                o.customer_phone,
                o.branch_id
        FROM order_service_orders o
        JOIN first_checkups fc ON o.customer_id = fc.customer_id
        WHERE o.status IN ('EXPORTED', 'PAID')
          AND o.created_at >= ${fromString}::timestamptz
          AND o.created_at < ${toString}::timestamptz
        ORDER BY o.branch_id;`);

      const existedTask = await this.writePrismaService.callServiceCallTask.findMany({
        where: {
          customerId: {
            in: firstVisits.map((customer) => customer.customer_id),
          },
          type: CallTaskType.NEW_CUSTOMER_AFTER_1_DAY,
          creatorType: CreatorType.SYSTEM,
          deadline,
        },
      });
      const customerIds = existedTask.map((c) => c.customerId);

      // Tạo dữ liệu cuộc gọi
      const tasks: Prisma.CallServiceCallTaskCreateManyInput[] = firstVisits
        .filter((c) => !customerIds.includes(c.customer_id))
        .map((customer) => ({
          platformId: 1,
          customerId: customer.customer_id,
          customerName: customer.customer_name,
          customerPhone: customer.customer_phone,
          branchId: customer.branch_id,
          type: CallTaskType.NEW_CUSTOMER_AFTER_1_DAY,
          creatorType: CreatorType.SYSTEM,
          deadline,
        }));

      // Tạo cuộc gọi cần thực hiện cho các khách hàng mới chưa có nhiệm vụ
      if (tasks.length > 0) {
        await this.writePrismaService.callServiceCallTask.createMany({
          data: tasks,
          skipDuplicates: true,
        });
        this.logger.info(`Created ${tasks.length} call task(s) successfully!`);
      } else {
        this.logger.info('No new call tasks were created because they already exist.');
      }
    } catch (error) {
      this.logger.error('Created call task error:', error);
    } finally {
      await this.writePrismaService.$disconnect();
    }
  }

  public async vipCustomerAfter2Days(deadline: Date) {
    try {
      const fromString = moment(deadline).tz(this.timezone).subtract(2, 'days').startOf('day')
        .toISOString();
      const toString = moment(deadline).tz(this.timezone).subtract(1, 'days').startOf('day')
        .toISOString();
      // Tìm các lần khám của khách hàng trong 2 ngày trước
      const vipCustomers = await this.writePrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        SELECT DISTINCT sw.customer_id, sw.customer_name, sw.customer_phone, vu.number_of_vip_uses, q.branch_id
        FROM clinic_service_visits v
        JOIN clinic_service_visit_movements m ON v.id = m.visit_id
        JOIN clinic_service_queues q ON m.queue_id = q.id
        JOIN clinic_service_service_usages su ON v.id = su.visit_id
        JOIN clinic_service_service_wallets sw ON su.product_id = sw.id
        JOIN report_service_vip_services vip ON (sw.product_id = vip.product_id AND sw.combo_id IS NULL)
            OR (sw.combo_id = vip.product_id AND sw.combo_id IS NOT NULL)
        JOIN vip_usages vu ON vu.customer_id = sw.customer_id
        WHERE su.created_at >= ${fromString}::timestamp
          AND su.created_at < ${toString}::timestamp
        ORDER BY q.branch_id;`);

      const existedTask = await this.writePrismaService.callServiceCallTask.findMany({
        where: {
          customerId: {
            in: vipCustomers.map((customer) => customer.customer_id),
          },
          type: CallTaskType.VIP_CUSTOMER_AFTER_2_DAYS,
          creatorType: CreatorType.SYSTEM,
          deadline,
        },
      });
      const customerIds = existedTask.map((c) => c.customerId);

      // Lọc và tạo nhiệm vụ mới cho những khách hàng VIP chưa có nhiệm vụ
      const tasks: Prisma.CallServiceCallTaskCreateManyInput[] = vipCustomers
        .filter((c) => !customerIds.includes(c.customer_id))
        .map((customer) => ({
          platformId: 1,
          customerId: customer.customer_id,
          customerName: customer.customer_name,
          customerPhone: customer.customer_phone,
          branchId: customer.branch_id,
          metadata: {
            vipServiceUsedTimes: customer.number_of_vip_uses,
          },
          type: CallTaskType.VIP_CUSTOMER_AFTER_2_DAYS,
          creatorType: CreatorType.SYSTEM,
          deadline,
        }));

      if (tasks.length > 0) {
        await this.writePrismaService.callServiceCallTask.createMany({
          data: tasks,
          skipDuplicates: true,
        });
        this.logger.info(`Created ${tasks.length} VIP call task(s) successfully!`);
      } else {
        this.logger.info('No new VIP call tasks were created because they already exist or have call logs.');
      }
    } catch (error) {
      this.logger.error('Error creating VIP call tasks:', error);
    } finally {
      await this.writePrismaService.$disconnect();
    }
  }

  //   private async lateAndHasMedicine(numberOfDays: '1 days' | '7 days' | '1 month' | '2 months', deadline: Date) {
  //     const date = moment(deadline).format('YYYY-MM-DD');
  //     // Lấy lần khám cuối cùng của các khách hàng trong danh sách cuộc hẹn trễ hẹn
  //     const lastVisitsNoSpa = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
  //       WITH ranked_appointments AS
  //           (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY visit_date DESC) AS rn
  //           FROM clinic_service_follow_up_appointments),
  //         temp_latest_appointments AS (SELECT customer_id, visit_id, visit_date, branch_id, appointment_date
  //           FROM ranked_appointments
  //           WHERE rn = 1
  //             AND DATE(appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
  //             ${Prisma.sql`DATE(${Prisma.raw(`'${date}'`)} AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)})`
  // }),
  //         spa_visits AS (
  //          SELECT csv.id as visit_id,
  //                 csv.customer_id,
  //                 csv.created_at as visit_date
  //          FROM clinic_service_visits csv
  //          JOIN clinic_service_service_usages cssu ON csv.id = cssu.visit_id
  //          WHERE (csv.staff_id IS NULL OR csv.staff_id = 0)
  //            AND cssu.status = 'DONE'
  //            AND csv.is_active = TRUE
  //         )
  //       SELECT DISTINCT csc.id as customer_id, csc.name as customer_name, csc.phone as customer_phone, la.branch_id,
  //                       TO_CHAR(la.appointment_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS appointment_date,
  //                       TO_CHAR(la.visit_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS last_visit_date
  //       FROM temp_latest_appointments la
  //       JOIN customer_service_customers csc ON csc.id = la.customer_id
  //       JOIN clinic_service_prescriptions csp ON csp.visit_id = la.visit_id AND csp.is_active = TRUE
  //       JOIN clinic_service_prescription_items cspi ON cspi.prescription_id = csp.id
  //       JOIN product_service_products p ON cspi.product_id = p.id
  //       WHERE cspi.quantity > 0
  //         AND cspi.is_active = TRUE
  //         AND p.group = 'MEDICINE'
  //       --- Không có lượt khám nào trong khoảng lượt đến cuối cùng và hôm nay
  //         AND NOT EXISTS (SELECT 1
  //                   FROM clinic_service_visits csv
  //                   WHERE csv.customer_id = la.customer_id
  //                     AND csv.created_at BETWEEN DATE(la.visit_date::timestamptz AT TIME ZONE
  //                                                     'Asia/Ho_Chi_Minh' + INTERVAL '1 days')
  //                       AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
  //                     AND csv.staff_id IS NOT NULL
  //                     AND csv.staff_id != 0
  //                     AND csv.is_active = TRUE)
  //       -- Không có lượt chăm sóc da nào từ lượt đến cuối cùng đến hôm nay
  //       AND NOT EXISTS (SELECT 1
  //                   FROM spa_visits sv
  //                   WHERE sv.customer_id = la.customer_id
  //                     AND sv.visit_date BETWEEN DATE(la.appointment_date::timestamptz AT TIME ZONE
  //                                                    'Asia/Ho_Chi_Minh' + INTERVAL '1 days')
  //                       AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)
  //       ORDER BY la.branch_id;`);

  //     // Lấy lần chăm sóc da cuối cùng của các khách hàng trong danh sách cuộc hẹn trễ hẹn
  //     let lastVisitsHasSpa = [];
  //     if (numberOfDays !== '1 days') {
  //       lastVisitsHasSpa = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
  //       WITH ranked_appointments AS
  //           (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY visit_date DESC) AS rn
  //           FROM clinic_service_follow_up_appointments),
  //         temp_latest_appointments AS (SELECT customer_id, visit_id, visit_date, branch_id, appointment_date
  //           FROM ranked_appointments
  //           WHERE rn = 1),
  //         spa_visits AS (
  //          SELECT csv.id as visit_id,
  //                 csv.customer_id,
  //                 csv.created_at as visit_date
  //          FROM clinic_service_visits csv
  //          JOIN clinic_service_service_usages cssu ON csv.id = cssu.visit_id
  //          WHERE (csv.staff_id IS NULL OR csv.staff_id = 0)
  //            AND cssu.status = 'DONE'
  //            AND csv.is_active = TRUE
  //         )
  //       SELECT DISTINCT csc.id as customer_id, csc.name as customer_name, csc.phone as customer_phone, la.branch_id,
  //                       TO_CHAR(la.appointment_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS appointment_date,
  //                       TO_CHAR(sv.visit_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS last_visit_date
  //       FROM temp_latest_appointments la
  //       JOIN customer_service_customers csc ON csc.id = la.customer_id
  //       JOIN clinic_service_prescriptions csp ON csp.visit_id = la.visit_id AND csp.is_active = TRUE
  //       JOIN clinic_service_prescription_items cspi ON cspi.prescription_id = csp.id
  //       JOIN product_service_products p ON cspi.product_id = p.id
  //       JOIN spa_visits sv ON sv.customer_id = la.customer_id
  //       AND sv.visit_date BETWEEN DATE(la.appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh' + INTERVAL '1 days')
  //                                    AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
  //       WHERE cspi.quantity > 0
  //         AND cspi.is_active = TRUE
  //         AND p.group = 'MEDICINE'
  //       AND EXISTS (SELECT 1
  //               FROM ranked_appointments
  //               WHERE rn = 1
  //                 AND DATE(appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
  //                 ${Prisma.sql`DATE(${Prisma.raw(`'${date}'`)} AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)})`})
  //       AND DATE(sv.visit_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
  //         ${Prisma.sql`DATE(${Prisma.raw(`'${date}'`)} AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)})`}
  //       AND (sv.visit_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)}) <=
  //           DATE(la.appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')
  //       AND NOT EXISTS (
  //           SELECT 1
  //           FROM spa_visits later_visits
  //           WHERE later_visits.customer_id = sv.customer_id
  //           AND later_visits.visit_date > sv.visit_date
  //       )
  //       ORDER BY la.branch_id;`);
  //     }

  //     let type: CallTaskType;
  //     switch (numberOfDays) {
  //       case '1 days':
  //         type = CallTaskType.LATE_1_DAY_HAS_MEDICINE;
  //         break;
  //       case '7 days':
  //         type = CallTaskType.LATE_7_DAYS_HAS_MEDICINE;
  //         break;
  //       case '1 month':
  //         type = CallTaskType.LATE_1_MONTH_HAS_MEDICINE;
  //         break;
  //       default:
  //         type = CallTaskType.LATE_2_MONTHS_HAS_MEDICINE;
  //         break;
  //     }

  //     const lastVisits = [
  //       ...lastVisitsNoSpa,
  //       ...lastVisitsHasSpa,
  //     ];

  //     const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
  //       where: {
  //         customerId: {
  //           in: lastVisits.map((customer) => customer.customer_id),
  //         },
  //         type,
  //         creatorType: CreatorType.SYSTEM,
  //         deadline,
  //       },
  //     });
  //     const customerIds = existedTask.map((c) => c.customerId);

  //     const tasks: Prisma.CallServiceCallTaskCreateManyInput[] = lastVisits
  //       .filter((c) => !customerIds.includes(c.customer_id))
  //       .map((customer) => ({
  //         platformId: 1,
  //         customerId: customer.customer_id,
  //         customerName: customer.customer_name,
  //         customerPhone: customer.customer_phone,
  //         branchId: customer.branch_id,
  //         type,
  //         metadata: {
  //           appointmentDate: customer.appointment_date,
  //           recentCheckupDate: customer.last_visit_date,
  //         },
  //         creatorType: CreatorType.SYSTEM,
  //         deadline: date ? moment(date).toDate() : deadline,
  //       }));

  //     if (tasks.length > 0) {
  //       await this.writePrismaService.callServiceCallTask.createMany({
  //         data: tasks,
  //         skipDuplicates: true,
  //       });
  //     } else {
  //       this.logger.info('No new VIP call tasks were created because they already exist or have call logs.');
  //     }
  //     this.logger.info(`Created ${tasks.length} call tasks successfully!`);
  //   }

  // private async lateAndNoMedicine(numberOfDays: '1 days' | '14 days' | '1 month' | '2 months', deadline: Date) {
  //   const date = moment(deadline).format('YYYY-MM-DD');
  //   // Lấy lần khám cuối cùng của các khách hàng trong danh sách cuộc hẹn trễ hẹn
  //   const lastVisitsNoSpa = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
  //     WITH ranked_appointments AS
  //         (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY appointment_date DESC) AS rn
  //         FROM clinic_service_follow_up_appointments),
  //       temp_latest_appointments AS (SELECT customer_id, visit_id, visit_date, branch_id, appointment_date
  //         FROM ranked_appointments
  //         WHERE rn = 1
  //           AND DATE(appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
  //           ${Prisma.sql`DATE(${Prisma.raw(`'${date}'`)} AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)})`
  //     }),
  //       spa_visits AS (
  //        SELECT csv.id as visit_id,
  //               csv.customer_id,
  //               csv.created_at as visit_date
  //        FROM clinic_service_visits csv
  //        JOIN clinic_service_service_usages cssu ON csv.id = cssu.visit_id
  //        WHERE (csv.staff_id IS NULL OR csv.staff_id = 0)
  //          AND cssu.status = 'DONE'
  //          AND csv.is_active = TRUE
  //       )
  //     SELECT DISTINCT csc.id as customer_id, csc.name as customer_name, csc.phone as customer_phone, la.branch_id,
  //                     TO_CHAR(la.appointment_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS appointment_date,
  //                     TO_CHAR(la.visit_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS last_visit_date
  //     FROM temp_latest_appointments la
  //     JOIN customer_service_customers csc ON csc.id = la.customer_id
  //     JOIN clinic_service_prescriptions csp ON csp.visit_id = la.visit_id AND csp.is_active = TRUE
  //     WHERE
  //       NOT EXISTS (SELECT 1
  //         FROM clinic_service_prescription_items cspi
  //                   JOIN product_service_products p ON cspi.product_id = p.id
  //         WHERE cspi.prescription_id = csp.id
  //           AND cspi.quantity > 0
  //           AND cspi.is_active = TRUE
  //           AND p.group = 'MEDICINE')
  //     --- Không có lượt khám nào trong khoảng lượt đến cuối cùng và hôm nay
  //       AND NOT EXISTS (SELECT 1
  //                 FROM clinic_service_visits csv
  //                 WHERE csv.customer_id = la.customer_id
  //                   AND csv.created_at BETWEEN DATE(la.visit_date::timestamptz AT TIME ZONE
  //                                                   'Asia/Ho_Chi_Minh' + INTERVAL '1 days')
  //                     AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
  //                   AND csv.staff_id IS NOT NULL
  //                   AND csv.staff_id != 0
  //                   AND csv.is_active = TRUE)
  //     -- Không có lượt chăm sóc da nào từ lượt đến cuối cùng đến hôm nay
  //     AND NOT EXISTS (SELECT 1
  //                 FROM spa_visits sv
  //                 WHERE sv.customer_id = la.customer_id
  //                   AND sv.visit_date BETWEEN DATE(la.appointment_date::timestamptz AT TIME ZONE
  //                                                  'Asia/Ho_Chi_Minh' + INTERVAL '1 days')
  //                     AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)
  //     ORDER BY la.branch_id;`);

  //   // Lấy lần chăm sóc da cuối cùng của các khách hàng trong danh sách cuộc hẹn trễ hẹn
  //   let lastVisitsHasSpa = [];
  //   if (numberOfDays !== '1 days') {
  //     lastVisitsHasSpa = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
  //     WITH ranked_appointments AS
  //         (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY appointment_date DESC) AS rn
  //         FROM clinic_service_follow_up_appointments),
  //       temp_latest_appointments AS (SELECT customer_id, visit_id, visit_date, branch_id, appointment_date
  //         FROM ranked_appointments
  //         WHERE rn = 1),
  //       spa_visits AS (
  //        SELECT csv.id as visit_id,
  //               csv.customer_id,
  //               csv.created_at as visit_date
  //        FROM clinic_service_visits csv
  //        JOIN clinic_service_service_usages cssu ON csv.id = cssu.visit_id
  //        WHERE (csv.staff_id IS NULL OR csv.staff_id = 0)
  //          AND cssu.status = 'DONE'
  //          AND csv.is_active = TRUE
  //       )
  //     SELECT DISTINCT csc.id as customer_id, csc.name as customer_name, csc.phone as customer_phone, la.branch_id,
  //                     TO_CHAR(la.appointment_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS appointment_date,
  //                     TO_CHAR(sv.visit_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS last_visit_date
  //     FROM temp_latest_appointments la
  //     JOIN customer_service_customers csc ON csc.id = la.customer_id
  //     JOIN clinic_service_prescriptions csp ON csp.visit_id = la.visit_id AND csp.is_active = TRUE
  //     JOIN spa_visits sv ON sv.customer_id = la.customer_id
  //     AND sv.visit_date BETWEEN DATE(la.appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh' + INTERVAL '1 days')
  //                                  AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
  //     WHERE NOT EXISTS
  //         (SELECT 1
  //         FROM clinic_service_prescription_items cspi
  //                   JOIN product_service_products p ON cspi.product_id = p.id
  //         WHERE cspi.prescription_id = csp.id
  //           AND cspi.quantity > 0
  //           AND cspi.is_active = TRUE
  //           AND p.group = 'MEDICINE')
  //     AND EXISTS (SELECT 1
  //             FROM ranked_appointments
  //             WHERE rn = 1
  //               AND DATE(appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
  //               ${Prisma.sql`DATE(${Prisma.raw(`'${date}'`)} AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)})`
  //       })
  //     AND DATE(sv.visit_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
  //       ${Prisma.sql`DATE(${Prisma.raw(`'${date}'`)} AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)})`}
  //     AND (sv.visit_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)}) <=
  //         DATE(la.appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')
  //     AND NOT EXISTS (SELECT 1
  //         FROM spa_visits
  //         WHERE DATE(sv.visit_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') < DATE(visit_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')
  //         AND customer_id = sv.customer_id)
  //     AND NOT EXISTS (
  //         SELECT 1
  //         FROM spa_visits later_visits
  //         WHERE later_visits.customer_id = sv.customer_id
  //         AND later_visits.visit_date > sv.visit_date
  //     )
  //     ORDER BY la.branch_id;`);
  //   }

  //   let type: CallTaskType;
  //   switch (numberOfDays) {
  //     case '1 days':
  //       type = CallTaskType.LATE_1_DAY_NO_MEDICINE;
  //       break;
  //     case '14 days':
  //       type = CallTaskType.LATE_14_DAYS_NO_MEDICINE;
  //       break;
  //     case '1 month':
  //       type = CallTaskType.LATE_1_MONTH_NO_MEDICINE;
  //       break;
  //     default:
  //       type = CallTaskType.LATE_2_MONTHS_NO_MEDICINE;
  //       break;
  //   }

  //   const lastVisits = [
  //     ...lastVisitsNoSpa,
  //     ...lastVisitsHasSpa,
  //   ];
  //   const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
  //     where: {
  //       customerId: {
  //         in: lastVisits.map((customer) => customer.customer_id),
  //       },
  //       type,
  //       creatorType: CreatorType.SYSTEM,
  //       deadline,
  //     },
  //   });
  //   const customerIds = existedTask.map((c) => c.customerId);

  //   const tasks: Prisma.CallServiceCallTaskCreateManyInput[] = lastVisits
  //     .filter((c) => !customerIds.includes(c.customer_id))
  //     .map((customer) => ({
  //       platformId: 1,
  //       customerId: customer.customer_id,
  //       customerName: customer.customer_name,
  //       customerPhone: customer.customer_phone,
  //       branchId: customer.branch_id,
  //       metadata: {
  //         appointmentDate: customer.appointment_date,
  //         recentCheckupDate: customer.last_visit_date,
  //       },
  //       type,
  //       creatorType: CreatorType.SYSTEM,
  //       deadline: date ? moment(date).toDate() : deadline,
  //     }));

  //   if (tasks.length > 0) {
  //     await this.writePrismaService.callServiceCallTask.createMany({
  //       data: tasks,
  //       skipDuplicates: true,
  //     });
  //   } else {
  //     this.logger.info('No new VIP call tasks were created because they already exist or have call logs.');
  //   }
  //   this.logger.info(`Created ${tasks.length} call tasks successfully!`);
  // }

  public async lateAndHasMedicine(numberOfDays: '1 days' | '7 days' | '1 month' | '2 months', deadline: Date) {
    const date = moment(deadline).format('YYYY-MM-DD');
    // Lấy lần khám cuối cùng của các khách hàng trong danh sách cuộc hẹn trễ hẹn
    const lastVisits = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
      WITH ranked_appointments AS
          (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY visit_date DESC) AS rn
          FROM clinic_service_follow_up_appointments),
        temp_latest_appointments AS (SELECT customer_id, visit_id, visit_date, branch_id, appointment_date
          FROM ranked_appointments
          WHERE rn = 1
            AND DATE(appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
            ${Prisma.sql`DATE(${Prisma.raw(`'${date}'`)} AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)})`
      })
      SELECT DISTINCT csc.id as customer_id, csc.name as customer_name, csc.phone as customer_phone, la.branch_id,
                      TO_CHAR(la.appointment_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS appointment_date,
                      TO_CHAR(la.visit_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS last_visit_date
      FROM temp_latest_appointments la
      JOIN customer_service_customers csc ON csc.id = la.customer_id
      JOIN clinic_service_prescriptions csp ON csp.visit_id = la.visit_id AND csp.is_active = TRUE
      JOIN clinic_service_prescription_items cspi ON cspi.prescription_id = csp.id
      JOIN product_service_products p ON cspi.product_id = p.id
      WHERE cspi.quantity > 0
        AND cspi.is_active = TRUE
        AND p.group = 'MEDICINE'
      --- Không có lượt khám nào trong khoảng lượt khám cuối cùng và hôm nay
        AND NOT EXISTS (SELECT 1
                  FROM clinic_service_visits csv
                  WHERE csv.customer_id = la.customer_id
                    AND csv.created_at BETWEEN DATE(la.visit_date::timestamptz AT TIME ZONE
                                                    'Asia/Ho_Chi_Minh' + INTERVAL '1 days')
                      AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                    AND csv.staff_id IS NOT NULL
                    AND csv.staff_id != 0
                    AND csv.is_active = TRUE)
      ORDER BY la.branch_id;`);

    let type: CallTaskType;
    switch (numberOfDays) {
      case '1 days':
        type = CallTaskType.LATE_1_DAY_HAS_MEDICINE;
        break;
      case '7 days':
        type = CallTaskType.LATE_7_DAYS_HAS_MEDICINE;
        break;
      case '1 month':
        type = CallTaskType.LATE_1_MONTH_HAS_MEDICINE;
        break;
      default:
        type = CallTaskType.LATE_2_MONTHS_HAS_MEDICINE;
        break;
    }

    const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
      where: {
        customerId: {
          in: lastVisits.map((customer) => customer.customer_id),
        },
        type,
        creatorType: CreatorType.SYSTEM,
        deadline,
      },
    });
    const customerIds = existedTask.map((c) => c.customerId);

    const tasks: Prisma.CallServiceCallTaskCreateManyInput[] = lastVisits
      .filter((c) => !customerIds.includes(c.customer_id))
      .map((customer) => ({
        platformId: 1,
        customerId: customer.customer_id,
        customerName: customer.customer_name,
        customerPhone: customer.customer_phone,
        branchId: customer.branch_id,
        type,
        metadata: {
          appointmentDate: customer.appointment_date,
          recentCheckupDate: customer.last_visit_date,
        },
        creatorType: CreatorType.SYSTEM,
        deadline,
      }));

    if (tasks.length > 0) {
      await this.writePrismaService.callServiceCallTask.createMany({
        data: tasks,
        skipDuplicates: true,
      });
    } else {
      this.logger.info('No new VIP call tasks were created because they already exist or have call logs.');
    }

    this.logger.info(`Created ${tasks.length} call tasks successfully!`);
  }

  public async lateAndNoMedicine(numberOfDays: '1 days' | '14 days' | '1 month' | '2 months', deadline: Date) {
    const date = moment(deadline).format('YYYY-MM-DD');
    // Lấy lần khám cuối cùng của các khách hàng trong danh sách cuộc hẹn trễ hẹn
    const lastVisits = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
      WITH ranked_appointments AS
          (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY visit_date DESC) AS rn
          FROM clinic_service_follow_up_appointments),
        temp_latest_appointments AS (SELECT customer_id, visit_id, visit_date, branch_id, appointment_date
          FROM ranked_appointments
          WHERE rn = 1
            AND DATE(appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
            ${Prisma.sql`DATE(${Prisma.raw(`'${date}'`)} AT TIME ZONE 'ASIA/HO_CHI_MINH' - INTERVAL ${Prisma.raw(`'${numberOfDays}'`)})`
      })
      SELECT DISTINCT csc.id                                                                        as customer_id,
            csc.name                                                                      as customer_name,
            csc.phone                                                                     as customer_phone,
            la.branch_id,
            TO_CHAR(la.appointment_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS appointment_date,
            TO_CHAR(la.visit_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')       AS last_visit_date
      FROM temp_latest_appointments la
      JOIN customer_service_customers csc ON csc.id = la.customer_id
      WHERE NOT EXISTS
          (SELECT 1
          FROM clinic_service_prescriptions csp
          JOIN clinic_service_prescription_items cspi ON cspi.prescription_id = csp.id
          JOIN product_service_products p ON cspi.product_id = p.id
          WHERE csp.visit_id = la.visit_id
            AND csp.is_active = TRUE
            AND cspi.quantity > 0
            AND csp.created_by_id > 0
            AND cspi.is_active = TRUE
            AND p.group = 'MEDICINE')
      ORDER BY la.branch_id;`);

    let type: CallTaskType;
    switch (numberOfDays) {
      case '1 days':
        type = CallTaskType.LATE_1_DAY_NO_MEDICINE;
        break;
      case '14 days':
        type = CallTaskType.LATE_14_DAYS_NO_MEDICINE;
        break;
      case '1 month':
        type = CallTaskType.LATE_1_MONTH_NO_MEDICINE;
        break;
      default:
        type = CallTaskType.LATE_2_MONTHS_NO_MEDICINE;
        break;
    }

    const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
      where: {
        customerId: {
          in: lastVisits.map((customer) => customer.customer_id),
        },
        type,
        creatorType: CreatorType.SYSTEM,
        deadline,
      },
    });
    const customerIds = existedTask.map((c) => c.customerId);

    const tasks: Prisma.CallServiceCallTaskCreateManyInput[] = lastVisits
      .filter((c) => !customerIds.includes(c.customer_id))
      .map((customer) => ({
        platformId: 1,
        customerId: customer.customer_id,
        customerName: customer.customer_name,
        customerPhone: customer.customer_phone,
        branchId: customer.branch_id,
        metadata: {
          appointmentDate: customer.appointment_date,
          recentCheckupDate: customer.last_visit_date,
        },
        type,
        creatorType: CreatorType.SYSTEM,
        deadline,
      }));

    if (tasks.length > 0) {
      await this.writePrismaService.callServiceCallTask.createMany({
        data: tasks,
        skipDuplicates: true,
      });
    } else {
      this.logger.info('No new VIP call tasks were created because they already exist or have call logs.');
    }
    this.logger.info(`Created ${tasks.length} call tasks successfully!`);
  }

  public async late(deadline: Date) {
    try {
      const fromString = moment(deadline).tz(this.timezone).subtract(1, 'days').startOf('day')
        .toISOString();
      const toString = moment(deadline).tz(this.timezone).startOf('day').toISOString();
      // Tìm các lần khám của khách hàng trong 2 ngày trước
      const vipCustomers = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        WITH clinic_visits AS (SELECT DISTINCT csv.customer_id
            FROM public.clinic_service_visits csv
            JOIN public.clinic_service_visit_movements csvm ON csv.id = csvm.visit_id
            JOIN public.clinic_service_queues csq ON csvm.queue_id = csq.id
            WHERE csv.created_at >= ${fromString}::timestamp AND csv.created_at < ${toString}::timestamp
              AND csv.is_active = TRUE), 
          late_appointments AS (SELECT ssa.id, ssa.customer_id, ssa.customer_phone, ssa.customer_name, ssa.branch_id
            FROM public.schedule_service_appointments ssa
            JOIN public.schedule_service_appointment_status ssas ON ssa.status_id = ssas.id
            WHERE ssa.customer_id NOT IN (SELECT customer_id FROM clinic_visits)
              AND DATE(ssa.date) = DATE(${toString})
              AND ssa.type = 'REGULAR' AND ssas.name ILIKE '%trễ hẹn%'
              AND ssa.creator_id > 0 AND ssa.is_active = TRUE),
          customers_without_future_appointments AS (SELECT la.*
            FROM late_appointments la
            LEFT JOIN public.schedule_service_appointments ssa ON la.customer_id = ssa.customer_id
              AND DATE(ssa.date) >= DATE(${moment(toString).add(1, 'day').toISOString()}) AND ssa.creator_id > 0 AND ssa.is_active = TRUE 
              AND ssa.status_id IN (SELECT ssas.id FROM schedule_service_appointment_status ssas WHERE ssas.name != 'Huỷ hẹn')
            WHERE ssa.id IS NULL)
        SELECT DISTINCT csc.id AS customer_id, csc.name AS customer_name, csc.phone AS customer_phone, cwfa.branch_id
        FROM customers_without_future_appointments cwfa
        JOIN customer_service_customers csc ON csc.id = cwfa.customer_id
        GROUP BY csc.id, csc.phone, cwfa.branch_id
        ORDER BY cwfa.branch_id;`);

      const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
        where: {
          customerId: {
            in: vipCustomers.map((customer) => customer.customer_id),
          },
          type: CallTaskType.LATE_1_DAY,
          creatorType: CreatorType.SYSTEM,
          deadline,
        },
      });
      const customerIds = existedTask.map((c) => c.customerId);

      // Lọc và tạo nhiệm vụ mới cho những khách hàng VIP chưa có nhiệm vụ
      const tasks: Prisma.CallServiceCallTaskCreateManyInput[] =
        vipCustomers
          .filter((c) => !customerIds.includes(c.customer_id))
          .map((customer) => ({
            platformId: 1,
            customerId: customer.customer_id,
            customerName: customer.customer_name,
            customerPhone: customer.customer_phone,
            branchId: customer.branch_id,
            type: CallTaskType.LATE_1_DAY,
            creatorType: CreatorType.SYSTEM,
            deadline,
          }));

      if (tasks.length > 0) {
        await this.writePrismaService.callServiceCallTask.createMany({
          data: tasks,
          skipDuplicates: true,
        });
        this.logger.info(`Created ${tasks.length} call task(s) successfully!`);
      } else {
        this.logger.info('No new call tasks were created because they already exist or have call logs.');
      }
    } catch (error) {
      this.logger.error('Error creating VIP call tasks:', error);
    } finally {
      await this.readPrismaService.$disconnect();
    }
  }

  public async newCustomerTelesales(deadline: Date) {
    try {
      const fromString = moment(deadline).tz(this.timezone).subtract(1, 'days').startOf('day')
        .toDate();
      const toString = moment(deadline).tz(this.timezone).startOf('day').toDate();

      const calls = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        WITH new_customers AS
          (SELECT DISTINCT c.id, c.name, c.phone, c.creator_id, c.creator_name, c.created_at
          FROM public.customer_service_customers c
          LEFT JOIN public.clinic_service_visits v ON c.id = v.customer_id
          WHERE (v.id IS NULL OR NOT EXISTS (SELECT 1
                    FROM order_service_orders o WHERE o.customer_id = c.id
                      AND (o.status = 'PAID' OR o.status = 'EXPORTED')))
            AND NOT EXISTS
              (SELECT 1 FROM schedule_service_appointments sa2
                WHERE sa2.customer_id = c.id
                  AND DATE(sa2.date) >= ${moment(fromString).format('YYYY-MM-DD')}::date))
        SELECT nc.id AS customer_id,
              name AS customer_name,
              phone AS customer_phone,
              creator_id,
              creator_name,
              created_at::timestamptz AS created_at
        FROM new_customers nc
        WHERE created_at >= ${fromString} AND created_at < ${toString}
        ORDER BY created_at DESC;`);

      const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
        where: {
          customerId: {
            in: calls.map((customer) => customer.customer_id),
          },
          type: CallTaskType.NEW_CUSTOMER_TELESALES,
          creatorType: CreatorType.SYSTEM,
          deadline,
        },
      });
      const customerIds = existedTask.map((c) => c.customerId);
      const tasks = calls.filter((c) => !customerIds.includes(c.customer_id))
        .map((task) => ({
          platformId: 1,
          customerId: task.customer_id,
          customerName: task.customer_name,
          customerPhone: task.customer_phone,
          type: CallTaskType.NEW_CUSTOMER_TELESALES,
          deadline,
          metadata: {
            creatorId: task.creator_id,
            creatorName: task.creator_name,
            createdAt: task.created_at,
          },
          creatorType: CreatorType.SYSTEM,
        }));

      if (tasks.length > 0) {
        await this.writePrismaService.callServiceCallTask.createMany({
          data: tasks,
          skipDuplicates: true,
        });
        this.logger.info(`Created ${tasks.length} call task(s) successfully!`);
      } else {
        this.logger.info('No new call tasks were created because they already exist or have call logs.');
      }
    } catch (error) {
      this.logger.error('Error creating call tasks:', error);
    } finally {
      await this.readPrismaService.$disconnect();
    }
  }

  public async cancelNewCustomerAppointment(deadline: Date) {
    try {
      const calls = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        WITH cancelled_customers AS (
            SELECT DISTINCT sa.customer_id
            FROM schedule_service_appointments sa
            JOIN schedule_service_appointment_status sas ON sa.status_id = sas.id
            WHERE DATE(sa.date) = ${moment(deadline).subtract(3, 'days').format('YYYY-MM-DD')}::date
            AND sas.name = 'Hủy hẹn'
            AND NOT EXISTS (
                SELECT 1
                FROM schedule_service_appointments sa2
                WHERE sa2.customer_id = sa.customer_id
                AND sa2.date > sa.date
            )
            AND NOT EXISTS ( SELECT 1 FROM clinic_service_visits csv WHERE csv.customer_id = sa.customer_id)
        )
        SELECT DISTINCT
            csc.id AS customer_id,
            csc.name AS customer_name,
            csc.phone AS customer_phone
        FROM cancelled_customers cc
        JOIN customer_service_customers csc ON csc.id = cc.customer_id;`);

      const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
        where: {
          customerId: {
            in: calls.map((customer) => customer.customer_id),
          },
          type: CallTaskType.NEW_CUSTOMER_CANCELLATION_TELESALES,
          creatorType: CreatorType.SYSTEM,
          deadline,
        },
      });
      const customerIds = existedTask.map((c) => c.customerId);
      const tasks = calls.filter((c) => !customerIds.includes(c.customer_id))
        .map((task) => ({
          platformId: 1,
          customerId: task.customer_id,
          customerName: task.customer_name,
          customerPhone: task.customer_phone,
          type: CallTaskType.NEW_CUSTOMER_CANCELLATION_TELESALES,
          deadline,
          metadata: {
            recentAppointmentStatus: 'Huỷ hẹn',
          },
          creatorType: CreatorType.SYSTEM,
        }));

      if (tasks.length > 0) {
        await this.writePrismaService.callServiceCallTask.createMany({
          data: tasks,
          skipDuplicates: true,
        });
        this.logger.info(`Created ${tasks.length} call task(s) successfully!`);
      } else {
        this.logger.info('No new call tasks were created because they already exist or have call logs.');
      }
    } catch (error) {
      this.logger.error('Error creating call tasks:', error);
    } finally {
      await this.readPrismaService.$disconnect();
    }
  }

  public async newCustomerNoShow(deadline: Date) {
    try {
      const customersWithoutVisits = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        SELECT csc.id    AS customer_id,
              csc.name  AS customer_name,
              csc.phone AS customer_phone,
              sa.status_id,
              sas.name  AS appointment_status
        FROM schedule_service_appointments sa
                JOIN schedule_service_appointment_status sas ON sa.status_id = sas.id
                JOIN customer_service_customers csc ON csc.id = sa.customer_id
        WHERE DATE(sa.date) = ${moment(deadline).subtract(1, 'days').format('YYYY-MM-DD')}::date
          AND sa.is_active = true
          AND sas.name = 'Trễ hẹn'
          AND NOT EXISTS (SELECT 1
                          FROM clinic_service_visits v
                          WHERE v.customer_id = sa.customer_id
                            AND v.is_active = true)`);

      const customersWithVisits = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        SELECT csc.id    AS customer_id,
              csc.name  AS customer_name,
              csc.phone AS customer_phone,
              sa.status_id,
              sas.name  AS appointment_status
        FROM schedule_service_appointments sa
                JOIN schedule_service_appointment_status sas ON sa.status_id = sas.id
                JOIN customer_service_customers csc ON csc.id = sa.customer_id
        WHERE DATE(sa.date) = ${moment(deadline).subtract(1, 'days').format('YYYY-MM-DD')}::date
          AND sa.is_active = true
          AND NOT EXISTS (SELECT 1
                          FROM schedule_service_appointments a
                          WHERE a.date > sa.date
                            AND a.is_active = true
                            AND a.customer_id = sa.customer_id)
          AND NOT EXISTS (SELECT 1
                          FROM order_service_orders o
                          WHERE o.is_active = true
                            AND o.customer_id = sa.customer_id)
          AND EXISTS (SELECT 1
                      FROM clinic_service_visits v
                      WHERE v.customer_id = sa.customer_id
                        AND v.is_active = true)`);

      const calls = [...customersWithoutVisits, ...customersWithVisits];

      const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
        where: {
          customerId: {
            in: calls.map((customer) => customer.customer_id),
          },
          type: CallTaskType.NEW_CUSTOMER_NO_SHOW_TELESALES,
          creatorType: CreatorType.SYSTEM,
          deadline,
        },
      });
      const customerIds = existedTask.map((c) => c.customerId);
      const tasks = calls.filter((c) => !customerIds.includes(c.customer_id))
        .map((task) => ({
          platformId: 1,
          customerId: task.customer_id,
          customerName: task.customer_name,
          customerPhone: task.customer_phone,
          type: CallTaskType.NEW_CUSTOMER_NO_SHOW_TELESALES,
          deadline,
          metadata: {
            recentAppointmentStatus: task.appointment_status,
          },
          creatorType: CreatorType.SYSTEM,
        }));

      if (tasks.length > 0) {
        await this.writePrismaService.callServiceCallTask.createMany({
          data: tasks,
          skipDuplicates: true,
        });
        this.logger.info(`Created ${tasks.length} call task(s) successfully!`);
      } else {
        this.logger.info('No new call tasks were created because they already exist or have call logs.');
      }
    } catch (error) {
      this.logger.error('Error creating call tasks:', error);
    } finally {
      await this.readPrismaService.$disconnect();
    }
  }

  public async reminderFollowUpCallHasMedicine(deadline: Date) {
    try {
      const startOfDay = moment(deadline, this.timezone).startOf('days').toDate();
      const calls = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        WITH future_appointments AS (
            SELECT DISTINCT customer_id
            FROM schedule_service_appointments sa
            JOIN schedule_service_appointment_status st ON sa.status_id = st.id
            WHERE date >= ${startOfDay}
            AND st.name = 'Mới'
        ),
        ranked_appointments AS (
            SELECT *,
                ROW_NUMBER() OVER (
                    PARTITION BY customer_id
                    ORDER BY visit_date DESC
                ) AS rn
            FROM clinic_service_follow_up_appointments
        )
        SELECT
            DISTINCT c.id as customer_id,
            c.name as customer_name,
            c.phone as customer_phone,
            ra.visit_date as last_visit_date,
            ra.branch_id,
            ra.appointment_date
        FROM ranked_appointments ra
        JOIN customer_service_customers c ON c.id = ra.customer_id
        JOIN clinic_service_prescriptions csp ON csp.visit_id = ra.visit_id AND csp.is_active = TRUE
        JOIN clinic_service_prescription_items cspi ON cspi.prescription_id = csp.id
        JOIN product_service_products p ON cspi.product_id = p.id
        WHERE cspi.quantity > 0
        AND cspi.is_active = TRUE
        AND p.group = 'MEDICINE'
        AND rn = 1
        AND DATE(ra.appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
            DATE(${deadline} AT TIME ZONE 'Asia/Ho_Chi_Minh' + INTERVAL '2 days')
        AND NOT EXISTS (
            SELECT 1
            FROM future_appointments fa
            WHERE fa.customer_id = ra.customer_id
        ORDER BY ra.branch_id)`);

      const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
        where: {
          customerId: {
            in: calls.map((customer) => customer.customer_id),
          },
          type: CallTaskType.FOLLOW_UP_REMINDER,
          creatorType: CreatorType.SYSTEM,
          deadline,
        },
      });
      const customerIds = existedTask.map((c) => c.customerId);
      const tasks = calls.filter((c) => !customerIds.includes(c.customer_id))
        .map((task) => ({
          platformId: 1,
          customerId: task.customer_id,
          customerName: task.customer_name,
          customerPhone: task.customer_phone,
          type: CallTaskType.FOLLOW_UP_REMINDER,
          branchId: task.branch_id,
          deadline,
          metadata: {
            recentAppointmentStatus: task.appointment_status,
            recentCheckupDate: task.last_visit_date,
          },
          creatorType: CreatorType.SYSTEM,
        }));

      if (tasks.length > 0) {
        await this.writePrismaService.callServiceCallTask.createMany({
          data: tasks,
          skipDuplicates: true,
        });
        this.logger.info(`Created ${tasks.length} call task(s) successfully!`);
      } else {
        this.logger.info('No new call tasks were created because they already exist or have call logs.');
      }
    } catch (error) {
      this.logger.error('Error creating call tasks:', error);
    } finally {
      await this.readPrismaService.$disconnect();
    }
  }

  public async reminderFollowUpCallNoMedicine(deadline: Date) {
    try {
      const startOfDay = moment(deadline, this.timezone).startOf('days').toDate();
      const calls = await this.readPrismaService.$queryRaw<CustomerInfo[]>(Prisma.sql`
        WITH future_appointments AS (
            SELECT DISTINCT customer_id
            FROM schedule_service_appointments sa
            JOIN schedule_service_appointment_status st ON sa.status_id = st.id
            WHERE date >= ${startOfDay}
            AND st.name = 'Mới'
        ),
        ranked_appointments AS (
            SELECT *,
                ROW_NUMBER() OVER (
                    PARTITION BY customer_id
                    ORDER BY visit_date DESC
                ) AS rn
            FROM clinic_service_follow_up_appointments
        )
        SELECT
            c.id as customer_id,
            c.name as customer_name,
            c.phone as customer_phone,
            ra.visit_date as last_visit_date,
            ra.branch_id,
            ra.appointment_date
        FROM ranked_appointments ra
        JOIN customer_service_customers c ON c.id = ra.customer_id
        JOIN clinic_service_prescriptions csp ON csp.visit_id = ra.visit_id AND csp.is_active = TRUE
        WHERE NOT EXISTS (SELECT 1
          FROM clinic_service_prescription_items cspi
                    JOIN product_service_products p ON cspi.product_id = p.id
          WHERE cspi.prescription_id = csp.id
            AND cspi.quantity > 0
            AND cspi.is_active = TRUE
            AND p.group = 'MEDICINE')
        AND rn = 1
        AND DATE(ra.appointment_date::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh') =
            DATE(${deadline} AT TIME ZONE 'Asia/Ho_Chi_Minh' + INTERVAL '2 days')
        AND NOT EXISTS (
            SELECT 1
            FROM future_appointments fa
            WHERE fa.customer_id = ra.customer_id
        ORDER BY ra.branch_id)`);

      const existedTask = await this.readPrismaService.callServiceCallTask.findMany({
        where: {
          customerId: {
            in: calls.map((customer) => customer.customer_id),
          },
          type: CallTaskType.FOLLOW_UP_REMINDER_NO_MEDICINE,
          creatorType: CreatorType.SYSTEM,
          deadline,
        },
      });
      const customerIds = existedTask.map((c) => c.customerId);
      const tasks = calls.filter((c) => !customerIds.includes(c.customer_id))
        .map((task) => ({
          platformId: 1,
          customerId: task.customer_id,
          customerName: task.customer_name,
          customerPhone: task.customer_phone,
          type: CallTaskType.FOLLOW_UP_REMINDER_NO_MEDICINE,
          branchId: task.branch_id,
          deadline,
          metadata: {
            recentAppointmentStatus: task.appointment_status,
            recentCheckupDate: task.last_visit_date,
          },
          creatorType: CreatorType.SYSTEM,
        }));

      if (tasks.length > 0) {
        await this.writePrismaService.callServiceCallTask.createMany({
          data: tasks,
          skipDuplicates: true,
        });
        this.logger.info(`Created ${tasks.length} call task(s) successfully!`);
      } else {
        this.logger.info('No new call tasks were created because they already exist or have call logs.');
      }
    } catch (error) {
      this.logger.error('Error creating call tasks:', error);
    } finally {
      await this.readPrismaService.$disconnect();
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_6AM, {
    timeZone: TIMEZONE_VN,
  })
  public async checkCallTasksForToday(deadline: Date) {
    const expectedCallTypes = [
      CallTaskType.NEW_CUSTOMER_TELESALES,
      CallTaskType.NEW_CUSTOMER_NO_SHOW_TELESALES,
      CallTaskType.NEW_CUSTOMER_CANCELLATION_TELESALES,
      CallTaskType.FOLLOW_UP_REMINDER,
      CallTaskType.FOLLOW_UP_REMINDER_NO_MEDICINE,
      CallTaskType.LATE_1_DAY_HAS_MEDICINE,
      CallTaskType.LATE_1_DAY_NO_MEDICINE,
      CallTaskType.LATE_7_DAYS_HAS_MEDICINE,
      CallTaskType.LATE_7_DAYS_NO_MEDICINE,
      CallTaskType.LATE_14_DAYS_HAS_MEDICINE,
      CallTaskType.LATE_14_DAYS_NO_MEDICINE,
      CallTaskType.LATE_1_MONTH_HAS_MEDICINE,
      CallTaskType.LATE_2_MONTHS_NO_MEDICINE,
      CallTaskType.VIP_CUSTOMER_AFTER_2_DAYS,
      CallTaskType.NEW_CUSTOMER_AFTER_1_DAY,
      CallTaskType.LATE_1_DAY,
    ];

    const missingTypes = [];

    for (const type of expectedCallTypes) {
      const count = await this.readPrismaService.callServiceCallTask.count({
        where: {
          type,
          creatorType: CreatorType.SYSTEM,
          deadline: {
            gte: moment(deadline).tz(this.timezone).startOf('day').toDate(),
            lte: moment(deadline).tz(this.timezone).endOf('day').toDate(),
          },
        },
      });

      if (count === 0) {
        missingTypes.push(type);
      }
    }

    if (missingTypes.length > 0) {
      this.logger.error(`Alert: Missing call tasks for types: ${missingTypes.join(', ')} for ${moment(deadline).format('YYYY-MM-DD')} (VN time)`);

      // Re-run the tasks for the missing types
      for (const type of missingTypes) {
        const jobId = `${type}:${moment(deadline).tz(this.timezone).format('YYYY-MM-DD')}`;
        await this.callTaskQueue.add(type, { deadline }, { jobId });
        this.logger.info(`Re-enqueued job: ${jobId} for type: ${type}`);
      }
    } else {
      this.logger.info(`All call tasks present for ${moment(deadline).format('YYYY-MM-DD')}`);
    }
  }
}
