import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { GetReExaminationDatesByReferenceCodesRequest, GetReExaminationDatesByReferenceCodesResponse } from '@n-protos/gen/src/protos/form-services_pb';
import { GetListTotalAmountInOrdersByListVisitIdRequest, GetListTotalAmountInOrdersByListVisitIdResponse } from '@n-protos/gen/src/protos/order-services_pb';
import { GetListProductByIdsRequest, GetListProductByIdsResponse } from '@n-protos/gen/src/protos/product-services_pb';
import { makePaginationResponse } from '@n-utils';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { OrderType, ProductGroup } from '@prisma/client';
import { firstValueFrom } from 'rxjs';
import { FilterMobileVisitsParams } from './dto/filter-mobile-visits.dto';
import { MobileClinicRepository } from './mobile-clinic.repositorty';
import { QueueRepository } from '../queues/queue.repository';

export interface QueueRule {
  id: string;
  hasForm: boolean;
  minutes: string;
  withoutForm: boolean;
}

export type QueueRules = QueueRule[];

export const DEFAULT_QUEUE_RULE_MINUTES = 5;

@Injectable()
export class MobileClinicService implements OnModuleInit {
  private formServiceClient;

  private productServiceClient;

  private orderClient;

  constructor(
    private readonly mobileClinicRepository: MobileClinicRepository,
    private readonly queueRepository: QueueRepository,
    @Inject('FORM_GRPC_SERVICE') private readonly formGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.formServiceClient = this.formGrpc.getService('FormServices');
    this.productServiceClient = this.productGrpc.getService('ProductServices');
    this.orderClient = this.orderGrpc.getService('OrderServices');
  }

  // Get re-examination date by last visit id
  async getMaxReExaminationDate(platformId: number, customerId: number) {
    const lastVisitId = await this.mobileClinicRepository.findLastVisitIdByCustomerId(platformId, customerId);

    if (!lastVisitId) {
      return null;
    }

    try {
      const request = new GetReExaminationDatesByReferenceCodesRequest({
        platformId,
        referenceCodes: [lastVisitId.id.toString()],
      });

      const response = new GetReExaminationDatesByReferenceCodesResponse(await firstValueFrom(this.formServiceClient.getReExaminationDatesByReferenceCodes(request)));

      const validDates = response.reExaminationDates.filter((date) => date !== null && date !== 'null');

      if (validDates.length === 0) {
        return null;
      }

      const maxReExaminationDate = validDates.reduce((max, date) => {
        const currentDate = new Date(date);
        return currentDate > max ? currentDate : max;
      }, new Date(validDates[0]));

      return maxReExaminationDate ?? null;
    } catch (error) {
      throw new BaseException(Errors.CLINIC.GET_RE_EXAMINATION_DATES_GRPC_FAILED);
    }
  }

  // Version 1: Get max re-examination date by visit ids
  // async getMaxReExaminationDateV1(platformId: number, customerId: number) {
  //   const listVisitIds = await this.mobileClinicRepository.findVisitIdsByCustomerId(platformId, customerId);

  //   if (listVisitIds.length === 0) {
  //     return null;
  //   }

  //   try {
  //     const request = new GetReExaminationDatesByReferenceCodesRequest({
  //       platformId,
  //       referenceCodes: listVisitIds.map((visitId) => visitId.id.toString()),
  //     });

  //     const response = new GetReExaminationDatesByReferenceCodesResponse(await firstValueFrom(this.formServiceClient.getReExaminationDatesByReferenceCodes(request)));

  //     const validDates = response.reExaminationDates.filter((date) => date !== null && date !== 'null');

  //     if (validDates.length === 0) {
  //       return null;
  //     }

  //     const maxReExaminationDate = validDates.reduce((max, date) => {
  //       const currentDate = new Date(date);
  //       return currentDate > max ? currentDate : max;
  //     }, new Date(validDates[0]));

  //     return maxReExaminationDate ?? null;
  //   } catch (error) {
  //     throw new BaseException(Errors.CLINIC.GET_RE_EXAMINATION_DATES_GRPC_FAILED);
  //   }
  // }

  async getListVisitsWithStaffAssignmentsByCustomerId(platformId: number, customerId: number, filter: FilterMobileVisitsParams) {
    const { page, pageSize } = filter;

    const visits = await this.mobileClinicRepository.findVisitsByCustomerId(platformId, customerId, { ...filter, page, pageSize });

    if (visits.length === 0) return [];

    const listVisitHistoryIds = visits.map((visit) => visit.id);

    const result = [];
    try {
      let orderAmounts = [];

      const getTotalAmountBody = new GetListTotalAmountInOrdersByListVisitIdRequest(
        {
          platformId,
          listVisitId: listVisitHistoryIds,
        },
      );

      const getTotalAmount = this.orderClient.getListTotalAmountInOrdersByListVisitId(getTotalAmountBody);

      const getTotalAmountResponse = new GetListTotalAmountInOrdersByListVisitIdResponse(
        await firstValueFrom(getTotalAmount),
      );

      orderAmounts = getTotalAmountResponse.orderAmounts;

      visits?.forEach((visit) => {
        // Lọc ra đơn theo visit
        const visitOrders = orderAmounts.filter(
          (orderAmount) => orderAmount.visitId === visit.id,
        );

        // Đếm số lượng đơn bán (SO) và số lượng đơn trả (SOR)
        const sellOrders = visitOrders.filter((o) => o.orderType === OrderType.SO);
        const returnOrders = visitOrders.filter((o) => o.orderType === OrderType.SOR);

        const sellCount = sellOrders.length;
        const returnCount = returnOrders.length;

        // Thành tiền = đơn bán - đơn trả
        const totalAmount = visitOrders.reduce(
          (acc, cur) => acc + Number(cur.totalAmount) * (cur.orderType === OrderType.SO ? 1 : -1),
          0,
        );

        result.push({
          id: visit.id,
          createdAt: visit.createdAt,
          doctor: {
            id: visit?.staffId,
            name: visit?.staffName,
            legalName: visit?.staffLegalName,
          },
          nurses: visit?.visitMovements?.map((movement) => ({
            id: movement.servedStaffId,
            name: movement.servedStaffName,
            phone: '',
          })),
          sellCount,
          returnCount,
          totalAmount,
          checkupFormFileUrl: visit.checkupFormFileUrl,
        });
      });
    } catch (error) {
      throw new BaseException(Errors.ORDER.GET_TOTAL_AMOUNT_FAILED);
    }

    return makePaginationResponse(result, page, pageSize, 0);
  }

  async getMedicalRecordInfoByVisitId(platformId: number, visitId: number) {
    return this.mobileClinicRepository.getMedicalRecordInfoByVisitId(platformId, visitId);
  }

  async getPrescriptionByVisitId(platformId: number, visitId: number) {
    const prescription = await this.mobileClinicRepository.getPrescriptionByVisitId(platformId, visitId);

    const productIds = prescription?.items?.map((item) => item.productId);

    if (productIds.length === 0) {
      return prescription;
    }

    try {
      const request = new GetListProductByIdsRequest({
        platformId,
        ids: productIds,
      });

      const response = new GetListProductByIdsResponse(await firstValueFrom(this.productServiceClient.getListProductByIds(request)));

      const products = response.products.map((product) => ({
        id: product.id,
        group: product.group,
      }));

      const medicineItems = prescription.items
        .filter((item) => !item.isAdditionalItemFromOrder)
        .filter((item) => products.find((product) => product.id === item.productId)?.group === ProductGroup.MEDICINE);

      return {
        ...prescription,
        items: medicineItems,
      };
    } catch (error) {
      throw new BaseException(Errors.MOBILE_CLINIC.GET_PRESCRIPTION_GRPC_FAILED);
    }
  }

  async getVisitById(platformId: number, visitId: number) {
    return this.mobileClinicRepository.getVisitById(platformId, visitId);
  }

  async getVisitWithWaitingCount(platformId: number, customerId: number) {
    const queueMovementStats = await this.mobileClinicRepository.getQueueMovementStatsByCustomer(platformId, customerId);
    if (!queueMovementStats) return null;
    const queue = await this.queueRepository.getById(platformId, queueMovementStats.queueId);
    if (!queue) return null;
    const { queueRules: rawQueueRules } = queue as { queueRules?: unknown };
    const queueRules: QueueRules = (Array.isArray(rawQueueRules)
      ? rawQueueRules
      : []) as QueueRules;
    const ruleHasForm = queueRules.find((r: QueueRule) => r.hasForm === true);
    const ruleWithoutForm = queueRules.find((r: QueueRule) => r.withoutForm === true);
    const minutesHasForm = ruleHasForm ? (Number(ruleHasForm.minutes) || DEFAULT_QUEUE_RULE_MINUTES) : DEFAULT_QUEUE_RULE_MINUTES;
    const minutesWithoutForm = ruleWithoutForm ? (Number(ruleWithoutForm.minutes) || DEFAULT_QUEUE_RULE_MINUTES) : DEFAULT_QUEUE_RULE_MINUTES;
    const waitingTime = (minutesHasForm * (queueMovementStats.filledByPharmacistCount || 0))
      + (minutesWithoutForm * (queueMovementStats.notFilledByPharmacistCount || 0));
    return {
      visitIndex: queueMovementStats.visitIndex,
      previousCountCustomer: queueMovementStats.count,
      waitingTime,
    };
  }
}
