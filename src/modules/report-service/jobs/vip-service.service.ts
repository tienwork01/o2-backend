/* eslint-disable no-restricted-syntax */
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { logger } from '@n-utils';
import { Injectable } from '@nestjs/common';
// import { Cron, CronExpression } from '@nestjs/schedule';
import { AssignedRole, Prisma } from '@prisma/client';
import moment from 'moment-timezone';
// import { ReportsRepository } from './reports.repository';

@Injectable()
export class VipService {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private jobQueue: (() => Promise<void>)[] = [];

  private isProcessing = false;

  private firstReportCode = 'REPORT_TYPE_3';

  private repeatReportCode = 'REPORT_TYPE_4';

  constructor(
    private readonly prismaWrite: PrismaService,
    private readonly prismaRead: PrismaReportService,
  ) { }

  private timezone = 'Asia/Bangkok';

  private startOfDay: Date = moment.tz(this.timezone).clone().startOf('day').toDate();

  private endOfDay: Date = moment.tz(this.timezone).clone().endOf('day').toDate();

  async execute() {
    const startTime = moment.tz(this.timezone);
    const endTime = moment.tz(this.timezone);

    // Get all the days between the start and end date
    const dates = [];
    const currentDate = startTime.clone();
    while (currentDate.isSameOrBefore(endTime)) {
      dates.push(currentDate.clone());
      currentDate.add(1, 'days');
    }

    for (const date of dates) {
      this.startOfDay = date.clone().startOf('day').toDate();
      this.endOfDay = date.clone().endOf('day').toDate();

      await this.reportIndirectType3Type4(this.startOfDay, this.endOfDay);
    }
  }

  async reportIndirectType3Type4(start: Date, end: Date) {
    this.jobQueue = [
      () => this.clearRecord(start, end),
      () => this.runSecondJob(start, end), // Mua hàng
      () => this.runFirstJob(start, end), // Update ngày thực hiện dịch vụ
      () => this.runThirdJob(start, end), // Trả hàng
    ];

    if (!this.isProcessing) {
      await this.processQueue();
    }
  }

  private async processQueue() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    while (this.jobQueue.length > 0) {
      const job = this.jobQueue.shift();
      if (job) {
        await job();
      }
    }

    this.isProcessing = false;
  }

  private async clearRecord(start: Date, end: Date) {
    this.logger.info(`Clearing records: ${start} - ${end}`);
    const records = await this.prismaRead.reportServiceVipPurchaseGroup.findMany({
      where: {
        paymentDate: { gte: start, lt: end },
      },
    });
    const recordIds = records.map((record) => record.id);

    await this.prismaWrite.$transaction([
      this.prismaWrite.reportServiceAssignedStaff.deleteMany({
        where: {
          purchaseGroupId: { in: recordIds },
        },
      }),
      this.prismaWrite.reportServiceVipServiceCommissionDetail.deleteMany({
        where: {
          purchaseGroupId: { in: recordIds },
        },
      }),
      this.prismaWrite.reportServiceVipPurchaseGroup.deleteMany({
        where: {
          id: { in: recordIds },
        },
      }),
    ]);
    this.logger.info('Records cleared');
  }

  private async runFirstJob(start: Date, end: Date) {
    this.logger.info(`Starting first job: ${start} - ${end}`);
    await this.prismaWrite.$executeRaw(Prisma.sql`
      WITH service_usages AS (
          SELECT
              csu.created_at,
              COALESCE(p.combo_id, p.product_id) as service_id,
              p.order_id
          FROM clinic_service_service_usages csu
          JOIN clinic_service_service_wallets p ON csu.product_id = p.id
          WHERE csu.created_at BETWEEN ${start} AND ${end}
      ),
      vip_services AS (
          SELECT
              rsvs.product_id,
              rsvs.type as service_type_id
          FROM report_service_vip_services rsvs
          WHERE rsvs.product_id IN (
              SELECT service_id FROM service_usages
          )
      ),
      filtered_usages AS (
          SELECT
              su.*,
              vs.service_type_id
          FROM service_usages su
          JOIN vip_services vs ON su.service_id = vs.product_id
      )
      UPDATE report_service_vip_service_commission_detail rsvscd
      SET
          date_of_service = fu.created_at,
          service_id = fu.service_id
      FROM filtered_usages fu
      JOIN report_service_vip_purchase_groups rsvspg
          ON rsvspg.order_id = fu.order_id
      JOIN report_service_report_types rsvrt
          ON rsvspg.report_type_id = rsvrt.id
      WHERE
          rsvscd.purchase_group_id = rsvspg.id
          AND rsvscd.service_type_id = fu.service_type_id
          AND date_of_service is null
          AND rsvrt.code = ${this.repeatReportCode};
      `);
    this.logger.info('First job completed');
  }

  private async runSecondJob(start: Date, end: Date) {
    this.logger.info(`Starting second job: ${start} - ${end}`);
    const platformId = 1;
    const batchSize = 100;
    let offset = 0;
    let hasMore = true;

    while (hasMore) {
      const reports = await this.prismaRead.$queryRaw<any[]>(Prisma.sql`WITH latest_payments AS MATERIALIZED (
            SELECT order_id, MAX(created_at) AS max_payment_date
            FROM order_service_payments
            WHERE created_at >= ${start}
              AND created_at < ${end}
            GROUP BY order_id
        ),
        first_customer_orders AS MATERIALIZED (
            SELECT o.customer_id, o.id AS first_order_id
            FROM order_service_orders o
                JOIN order_service_payments p ON o.id = p.order_id
            WHERE o.platform_id = 1
            AND o.order_type = 'SO'
            AND NOT EXISTS (SELECT 1
                FROM order_service_orders o2
                    JOIN order_service_payments p2 ON o2.id = p2.order_id
                WHERE o2.customer_id = o.customer_id
                AND p2.created_at < p.created_at)),
        valid_orders AS MATERIALIZED (
          SELECT DISTINCT
            lp.order_id, 
            lp.max_payment_date, 
            o.customer_id, 
            o.customer_name, 
            o.code AS order_code, 
            o.branch_id, 
            o.created_at 
          FROM 
            latest_payments lp 
            JOIN order_service_orders o ON lp.order_id = o.id 
            LEFT JOIN first_customer_orders fco ON o.customer_id = fco.customer_id 
          WHERE 
            (o.id != fco.first_order_id OR fco.first_order_id IS NULL)
              AND o.order_type = 'SO'
        ), 
        active_service_types AS MATERIALIZED (
            SELECT rst.id AS service_type_id,
                  rs.product_id,
                  rstc3.commission_amount AS first_purchase_commission,
                  rstc4.commission_amount AS repeat_purchase_commission,
                  rsr3.code AS first_purchase_report_code,
                  rsr4.code AS repeat_purchase_report_code
            FROM report_service_vip_service_types rst
            JOIN report_service_vip_services rs ON rst.id = rs.type
            JOIN report_service_vip_service_type_commission_amounts rstc3 
                ON rst.id = rstc3.service_type_id
            JOIN report_service_report_types rsr3 
                ON rstc3.report_id = rsr3.id AND rsr3.code = ${this.firstReportCode}
            JOIN report_service_vip_service_type_commission_amounts rstc4 
                ON rst.id = rstc4.service_type_id
            JOIN report_service_report_types rsr4 
                ON rstc4.report_id = rsr4.id AND rsr4.code = ${this.repeatReportCode}
            WHERE rst.is_active = TRUE
              AND rs.is_active = TRUE
              AND rstc3.is_active = TRUE
              AND rstc4.is_active = TRUE
              AND rst.platform_id = ${platformId}
        )
        SELECT vo.order_id, 
              vo.customer_id, 
              vo.customer_name, 
              vo.order_code, 
              vo.branch_id, 
              b.name AS branch_name,
              vo.max_payment_date AS payment_date,
              cd.commission_details,
              as_info.assigned_staffs,
              vs_info.vip_staffs
        FROM valid_orders vo
                JOIN category_service_categories b ON b.id = vo.branch_id
                JOIN LATERAL (
                  SELECT jsonb_agg(DISTINCT jsonb_build_object(
                    'service_type_id', ast.service_type_id,
                    'report_code', CASE
                        WHEN NOT EXISTS (SELECT 1
                          FROM order_service_orders prev_o
                            JOIN order_service_items prev_oi ON prev_o.id = prev_oi.order_id
                            JOIN active_service_types prev_ast ON prev_oi.product_id = prev_ast.product_id
                          WHERE prev_o.customer_id = vo.customer_id
                            AND prev_o.status IN ('PAID', 'EXPORTED')
                            AND prev_o.created_at < vo.created_at
                            AND ast.service_type_id = prev_ast.service_type_id)
                        THEN ast.first_purchase_report_code
                        ELSE ast.repeat_purchase_report_code
                      END,
                    'commission_amount', CASE
                          WHEN NOT EXISTS (SELECT 1
                            FROM order_service_orders prev_o
                              JOIN order_service_items prev_oi ON prev_o.id = prev_oi.order_id
                              JOIN active_service_types prev_ast ON prev_oi.product_id = prev_ast.product_id
                            WHERE prev_o.customer_id = vo.customer_id
                              AND prev_o.status IN ('PAID', 'EXPORTED')
                              AND prev_o.created_at < vo.created_at
                              AND ast.service_type_id = prev_ast.service_type_id)
                          THEN ast.first_purchase_commission
                          ELSE ast.repeat_purchase_commission
                        END,
                    'is_first_purchase', CASE
                        WHEN NOT EXISTS (SELECT 1
                          FROM order_service_orders prev_o
                            JOIN order_service_items prev_oi ON prev_o.id = prev_oi.order_id
                            JOIN active_service_types prev_ast ON prev_oi.product_id = prev_ast.product_id
                          WHERE prev_o.customer_id = vo.customer_id
                            AND prev_o.status IN ('PAID', 'EXPORTED')
                            AND prev_o.created_at < vo.created_at
                            AND ast.service_type_id = prev_ast.service_type_id)
                        THEN TRUE
                        ELSE FALSE
                        END
                  )) AS commission_details
            FROM order_service_items oi
                    JOIN active_service_types ast ON oi.product_id = ast.product_id
            WHERE oi.order_id = vo.order_id
            ) cd ON cd.commission_details IS NOT NULL AND cd.commission_details != '[]'::jsonb
                LEFT JOIN LATERAL (
            SELECT COALESCE(jsonb_agg(DISTINCT jsonb_build_object(
                    'staff_id', cssa.staff_id,
                    'staff_name', cssa.staff_name,
                    'staff_title_id', cssa.staff_title_id,
                    'staff_title_name', rsc.name
                                      )), '[]'::jsonb) AS assigned_staffs
            FROM customer_service_staff_assignments cssa
            JOIN public.category_service_categories rsc on cssa.staff_title_id = rsc.id
            WHERE vo.customer_id = cssa.customer_id
              AND cssa.is_active = true
              AND cssa.created_at <= vo.max_payment_date
            ) AS as_info ON TRUE
                LEFT JOIN LATERAL (
                  SELECT 
                    COALESCE(
                      jsonb_agg(
                        DISTINCT jsonb_build_object(
                          'staff_id', staff_id, 
                          'staff_name', staff_name, 
                          'staff_title_id', staff_title_id, 
                          'staff_title_name', staff_title_name, 
                          'report_code', report_code
                        )
                      ), 
                      '[]' :: jsonb
                    ) AS vip_staffs 
                  FROM (
                      SELECT 
                        DISTINCT COALESCE(rsvc.creator_id, cssa.staff_id) AS staff_id, 
                        COALESCE(rsvc.creator_name, cssa.staff_name) AS staff_name, 
                        COALESCE(rsvc.creator_title_id, cssa.staff_title_id) AS staff_title_id, 
                        rsc.name AS staff_title_name, 
                        commission_detail ->> 'report_code' AS report_code
                      FROM 
                        jsonb_array_elements(cd.commission_details) AS commission_detail 
                        LEFT JOIN report_service_vip_service_types rsvst ON rsvst.id = (
                          commission_detail ->> 'service_type_id'
                        ):: bigint 
                        LEFT JOIN report_service_vip_consultations rsvc ON commission_detail ->> 'report_code' = ${this.firstReportCode} 
                        AND rsvc.customer_id = vo.customer_id 
                        AND rsvc.service_type_code = rsvst.code 
                        -- AND rsvc.created_at <= vo.max_payment_date 
                        AND ((rsvc.is_active = false AND rsvc.created_at <= vo.max_payment_date AND
                          rsvc.updated_at >= vo.max_payment_date)
                          OR (rsvc.is_active = true AND rsvc.created_at <= vo.max_payment_date))
                        LEFT JOIN customer_service_staff_assignments cssa ON commission_detail ->> 'report_code' = ${this.repeatReportCode} 
                        AND cssa.customer_id = vo.customer_id 
                        -- AND cssa.is_active = true
                        -- AND cssa.created_at <= vo.max_payment_date
                        AND ((cssa.is_active = false AND cssa.created_at <= vo.max_payment_date AND
                          cssa.updated_at >= vo.max_payment_date)
                          OR (cssa.is_active = true AND cssa.created_at <= vo.max_payment_date)) 
                        JOIN report_service_commission_titles ct ON (
                          commission_detail ->> 'report_code' = ${this.firstReportCode}  
                          AND ct.title_id = rsvc.creator_title_id 
                          AND ct.report_id = (
                            SELECT id 
                            FROM report_service_report_types 
                            WHERE code = ${this.firstReportCode}
                          )
                        )
                        OR (
                          commission_detail ->> 'report_code' = ${this.repeatReportCode} 
                          AND ct.title_id = cssa.staff_title_id 
                          AND ct.report_id = (
                            SELECT 
                              id 
                            FROM 
                              report_service_report_types 
                            WHERE 
                              code = ${this.repeatReportCode}
                          )
                        ) 
                        JOIN category_service_categories rsc ON rsc.id = COALESCE(
                          rsvc.creator_title_id, cssa.staff_title_id
                        ) 
                      WHERE 
                        commission_detail ->> 'report_code' IN (
                          ${this.firstReportCode}, ${this.repeatReportCode}
                        ) 
                        AND (
                          (
                            commission_detail ->> 'report_code' = ${this.firstReportCode} 
                            AND rsvc.creator_id IS NOT NULL
                          ) 
                          OR (
                            commission_detail ->> 'report_code' = ${this.repeatReportCode}  
                            AND cssa.staff_id IS NOT NULL
                          )
                        )
                    ) subquery
                ) AS vs_info ON TRUE 
        WHERE vs_info.vip_staffs != '[]'::jsonb
        ORDER BY vo.order_id
        LIMIT ${batchSize} OFFSET ${offset};`);

      if (reports.length === 0) {
        hasMore = false;
        break;
      }

      // eslint-disable-next-line no-restricted-syntax
      for (const row of reports) {
        await this.processSecondJobRow(row, platformId);
      }

      if (reports.length < batchSize) {
        hasMore = false;
      } else {
        offset += batchSize;
      }
    }

    this.logger.info('Second job completed');
  }

  private async runThirdJob(start: Date, end: Date) {
    this.logger.info(`Starting third job: ${start} - ${end}`);
    const platformId = 1;
    const batchSize = 100;
    let offset = 0;
    let hasMore = true;

    while (hasMore) {
      const reports = await this.prismaRead.$queryRaw<any[]>(
        Prisma.sql`
        WITH latest_payments AS MATERIALIZED (
          SELECT order_id,  MAX(created_at) AS max_payment_date 
          FROM order_service_payments 
          WHERE created_at >= ${start} AND created_at < ${end}
          GROUP BY order_id
        ), 
        valid_sor_orders AS MATERIALIZED (
          SELECT DISTINCT
            o.id AS order_id, 
            o.customer_id, 
            o.customer_name, 
            o.code AS order_code, 
            o.branch_id, 
            o.reference_code, 
            lp.max_payment_date 
          FROM 
            order_service_orders o 
            JOIN latest_payments lp ON o.id = lp.order_id 
          WHERE 
            o.order_type = 'SOR' 
            AND o.status IN ('REFUNDED', 'IMPORTED') 
            AND o.created_at < ${end}
        ), 
        active_service_types AS MATERIALIZED (
          SELECT 
            rst.id AS service_type_id, 
            rs.product_id, 
            rsrt.code AS first_purchase_report_code 
          FROM 
            report_service_vip_service_types rst 
            JOIN report_service_vip_services rs ON rst.id = rs.type 
            JOIN report_service_report_types rsrt ON rsrt.code = ${this.firstReportCode}
            OR rsrt.code = ${this.repeatReportCode} 
          WHERE 
            rst.is_active = TRUE 
            AND rs.is_active = TRUE 
            AND rsrt.is_active = TRUE 
            AND rst.platform_id = ${platformId}
        ), 
        sor_items AS MATERIALIZED (
          SELECT 
            oi.order_id, 
            array_agg(DISTINCT ast.service_type_id) AS service_type_ids 
          FROM 
            order_service_items oi 
            JOIN active_service_types ast ON oi.product_id = ast.product_id 
            JOIN valid_sor_orders vso ON oi.order_id = vso.order_id 
          WHERE oi.quantity > 0
          GROUP BY 
            oi.order_id
        ), 
        original_orders AS MATERIALIZED (
          SELECT 
            vso.order_id AS sor_order_id, 
            rsvpg.id AS purchase_group_id, 
            rsvpg.order_id AS original_order_id 
          FROM 
            valid_sor_orders vso 
            JOIN report_service_vip_purchase_groups rsvpg ON vso.reference_code = rsvpg.order_code
        ), 
        vip_staffs AS MATERIALIZED (
          SELECT oo.sor_order_id,
            jsonb_agg(DISTINCT jsonb_build_object(
              'staff_id', rsas.staff_id,
              'staff_name', rsas.staff_name,
              'staff_title_id', rsas.title_id,
              'staff_title_name', rsc.name,
              'report_code', rsrt.code
            )) AS vip_staffs
          FROM original_orders oo
            JOIN report_service_assigned_staffs rsas ON oo.purchase_group_id = rsas.purchase_group_id
            JOIN category_service_categories rsc ON rsas.title_id = rsc.id
            JOIN report_service_report_types rsrt ON rsrt.id = (
              SELECT report_type_id
              FROM report_service_vip_purchase_groups
              WHERE id = oo.purchase_group_id)
          WHERE rsas.role = 'VIP_CONSULTANT'
          GROUP BY oo.sor_order_id
        ),
        assigned_staffs AS MATERIALIZED (
          SELECT oo.sor_order_id,
            jsonb_agg(DISTINCT jsonb_build_object(
              'staff_id', rsas.staff_id,
              'staff_name', rsas.staff_name,
              'staff_title_id', rsas.title_id,
              'staff_title_name', rsc.name
            )) AS assigned_staffs
          FROM original_orders oo
            JOIN report_service_assigned_staffs rsas ON oo.purchase_group_id = rsas.purchase_group_id
            JOIN category_service_categories rsc ON rsas.title_id = rsc.id
          WHERE rsas.role = 'MANAGER'
          GROUP BY oo.sor_order_id
        ),
        commission_details AS MATERIALIZED (
          SELECT oo.sor_order_id AS order_id, 
            jsonb_agg(DISTINCT jsonb_build_object(
                'service_type_id', unnested_service_type_id, 
                'report_code', rsrt.code, 'commission_amount', 
                rsvcd.commission_amount
              )) AS commission_details 
          FROM original_orders oo 
            JOIN sor_items si ON oo.sor_order_id = si.order_id CROSS 
            JOIN UNNEST(si.service_type_ids) AS unnested_service_type_id 
            JOIN report_service_vip_service_commission_detail rsvcd ON unnested_service_type_id = rsvcd.service_type_id 
            AND oo.purchase_group_id = rsvcd.purchase_group_id 
            AND rsvcd.rewarded = true
            JOIN report_service_report_types rsrt ON rsrt.id = (
              SELECT report_type_id 
              FROM report_service_vip_purchase_groups 
              WHERE id = oo.purchase_group_id) 
          GROUP BY oo.sor_order_id
        ) 
        SELECT 
          vso.order_id, 
          vso.customer_id, 
          vso.customer_name, 
          vso.order_code, 
          vso.branch_id, 
          rsc.name as branch_name,
          vso.max_payment_date AS payment_date, 
          vso.reference_code, 
          cd.commission_details, 
          COALESCE(
            as_info.assigned_staffs, '[]' :: jsonb
          ) AS assigned_staffs, 
          COALESCE(vs_info.vip_staffs, '[]' :: jsonb) AS vip_staffs 
        FROM 
          valid_sor_orders vso 
          JOIN category_service_categories rsc ON rsc.id = vso.branch_id
          INNER JOIN commission_details cd ON vso.order_id = cd.order_id 
          LEFT JOIN assigned_staffs as_info ON vso.order_id = as_info.sor_order_id 
          INNER JOIN vip_staffs vs_info ON vso.order_id = vs_info.sor_order_id 
        ORDER BY vso.order_id
        LIMIT ${batchSize} OFFSET ${offset};`,
      );

      if (reports.length === 0) {
        hasMore = false;
        break;
      }

      for (const row of reports) {
        await this.processThirdJobRow(row, platformId);
      }

      if (reports.length < batchSize) {
        hasMore = false;
      } else {
        offset += batchSize;
      }
    }
    this.logger.info('Third job completed');
  }

  // Helper methods for the second and third jobs
  private async processSecondJobRow(row, platformId) {
    const reportCodes = [...new Set(
      row.commission_details.flatMap((commissionDetail) =>
        commissionDetail.report_code),
    )];

    if (row.vip_staffs.length === 0) {
      return;
    }

    for (const reportCode of reportCodes) {
      await this.createOrUpdateVipPurchaseGroup(row, reportCode, platformId);
    }
  }

  private async processThirdJobRow(row, platformId) {
    const reportCodes = [...new Set(
      row.commission_details.flatMap((commissionDetail) =>
        commissionDetail.report_code),
    )];

    if (row.vip_staffs.length === 0) {
      return;
    }

    for (const reportCode of reportCodes) {
      await this.createOrUpdateVipPurchaseGroup(row, reportCode, platformId);
    }
  }

  private async createOrUpdateVipPurchaseGroup(row, reportCode, platformId) {
    const commissionDetails = this.prepareCommissionDetails(row, reportCode, platformId);
    const totalCommission = this.calculateTotalCommission(commissionDetails, row.order_code);
    const assignedStaffs = this.prepareAssignedStaffs(row, reportCode, platformId);
    const vipConsultationList = this.prepareVipConsultationList(row, reportCode, platformId);

    if (vipConsultationList.length) {
      await this.prismaWrite.reportServiceVipPurchaseGroup.create({
        data: {
          reportType: {
            connect: {
              platformId_code: {
                code: reportCode as string,
                platformId,
              },
            },
          },
          platformId,
          customerId: row.customer_id,
          customerName: row.customer_name,
          orderId: row.order_id,
          orderCode: row.order_code,
          paymentDate: row.payment_date,
          branchId: row.branch_id,
          branchName: row.branch_name,
          bonusAmount: totalCommission / vipConsultationList.length,
          assignedStaffs: {
            createMany: {
              data: [
                ...vipConsultationList,
                ...assignedStaffs,
              ],
            },
          },
          commissionDetails: {
            createMany: {
              data: commissionDetails,
            },
          },
        },
      });
    }
  }

  private prepareCommissionDetails(row, reportCode, platformId) {
    return row.commission_details
      .filter((staff) => staff.report_code === reportCode)
      .map((commision) => ({
        platformId,
        serviceTypeId: commision.service_type_id,
        commissionAmount: commision.commission_amount,
        rewarded: true,
        // rewarded: commision.report_code === this.firstReportCode || row.order_code.startsWith('SOR'),
      }));
  }

  private calculateTotalCommission(commissionDetails, orderCode) {
    if (orderCode.startsWith('SOR')) {
      return commissionDetails.reduce((acc, curr) => acc - Number(curr.commissionAmount), 0);
    }
    return commissionDetails.reduce((acc, curr) => acc + Number(curr.commissionAmount), 0);
  }

  private prepareAssignedStaffs(row, reportCode, platformId) {
    if (reportCode === this.firstReportCode) {
      return row.assigned_staffs.map((staff) => ({
        platformId,
        staffId: staff.staff_id,
        staffName: staff.staff_name,
        titleId: staff.staff_title_id,
        titleName: staff.staff_title_name,
        role: AssignedRole.MANAGER,
      }));
    }
    return [];
  }

  private prepareVipConsultationList(row, reportCode, platformId) {
    return row.vip_staffs
      .filter((staff) => staff.report_code === reportCode)
      .map((staff) => ({
        platformId,
        staffId: staff.staff_id,
        staffName: staff.staff_name,
        titleId: staff.staff_title_id,
        titleName: staff.staff_title_name,
        role: AssignedRole.VIP_CONSULTANT,
      }));
  }
}
