import moment from 'moment-timezone';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  CategoryType,
  CreatorType,
  TreatmentDoseStatus,
  UsagePeriodUnit,
} from '@prisma/client';
import { Errors } from '@n-constants/error.constant';
import { BaseException } from '@n-exceptions/exception.filter';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { GetListFieldResponsesByReferenceCodeAndNameRequest, GetListFieldResponsesByReferenceCodeAndNameResponse } from '@n-protos/gen/src/protos/form-services_pb';
import { GetListProductByActiveIngredientIdsRequest, GetListProductByActiveIngredientIdsResponse } from '@n-protos/gen/src/protos/product-services_pb';
import {
  FindFirstVisitReachingAccumulatedDoseRequest,
  FindFirstVisitReachingAccumulatedDoseResponse,
  GetNetQuantityByCustomerAndProductsRequest,
  GetNetQuantityByCustomerAndProductsResponse,
  GetQuantityProductOfVisitRequest,
  GetQuantityProductOfVisitResponse,
} from '@n-protos/gen/src/protos/order-services_pb';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { FIELDS } from '@n-constants';
import { CategoryRepository } from '../categories/category.repository';
import { CreateTreatmentDoseParams } from './dtos/create-treatment-dose.dto';
import { FilterTreatmentDoseParams } from './dtos/filter-treatment-dose.dto';
import { TreatmentDoseRepository } from './treatment-dose.repository';
import { DoseLogRepository } from '../dose-logs/dose-log.repository';
import { CreatorInfo } from './dtos/creator-info.dto';
import { UpdateTreatmentDoseParams } from './dtos/update-treatment-dose.dto';
import { VisitRepository } from '../visits/visit.repository';
import { PrescriptionsRepository } from '../prescriptions/prescriptions.repository';

type Dose = {
  id: number;
  visits: { accumulatedDose: number }[];
  dosePerWeight: number;
  weight: number;
  expectedEndDate?: string | Date;
};

@Injectable()
export class TreatmentDoseService {
  private formClient;

  private customerClient;

  private productClient;

  private orderClient;

  constructor(
    private readonly treatmentDoseRepository: TreatmentDoseRepository,
    private readonly doseLogRepository: DoseLogRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly visitRepository: VisitRepository,
    private readonly prescriptionsRepository: PrescriptionsRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject('FORM_GRPC_SERVICE') private readonly formGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.formClient = this.formGrpc.getService('FormServices');
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.productClient = this.productGrpc.getService('ProductServices');
    this.orderClient = this.orderGrpc.getService('OrderServices');
  }

  private isDateBeforeNow(dateToCompare: string | Date): boolean {
    return moment(dateToCompare)
      .tz(TIMEZONE_VN)
      .startOf('day')
      .isBefore(moment().tz(TIMEZONE_VN).startOf('day'));
  }

  async create(
    platformId: number,
    { customerId, isForced, ...rest }: CreateTreatmentDoseParams,
    creatorInfo: CreatorInfo,
  ) {
    let status: TreatmentDoseStatus = TreatmentDoseStatus.ACTIVE;
    let endDate = null;

    const productActiveIngredientExistence = await this.categoryRepository.checkCategoriesExistence([rest.productActiveIngredientId], platformId, CategoryType.product_active_ingredient);
    if (!productActiveIngredientExistence) {
      throw new BaseException(Errors.CLINIC.PRODUCT_ACTIVE_INGREDIENT_NOT_FOUND);
    }

    const findCustomerByIdBody = new FindCustomerByIdRequest(
      {
        platformId,
        customerId,
      },
    );
    const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);
    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(findCustomerById),
    );
    if (!customer) {
      throw new BaseException(Errors.CLINIC.CUSTOMER_NOT_FOUND);
    }

    const treatmentDoseExistence = await this.treatmentDoseRepository.checkTreatmentDoseExistence(platformId, customerId, rest.productActiveIngredientId);
    if (treatmentDoseExistence) {
      throw new BaseException(Errors.CLINIC.TREATMENT_DOSE_ALREADY_EXISTS);
    }

    const isDateBeforeNow = this.isDateBeforeNow(rest.startDate);

    if (isDateBeforeNow) {
      const visit = await this.findFirstVisitReachingTargetDose(platformId, rest.productActiveIngredientId, customerId, rest.startDate, rest.dosePerWeight * rest.weight);

      if (visit?.visitId) {
        status = TreatmentDoseStatus.COMPLETED;
        endDate = visit.followUpDate;
      }
    }

    if (!isForced && status === TreatmentDoseStatus.COMPLETED) {
      throw new BaseException(Errors.CLINIC.OVERDOSE_DETECTED);
    }

    const result = await this.txHost.withTransaction(async () => {
      const treatmentDose = await this.txHost.tx.clinicServiceTreatmentDose.create({
        data: {
          dosePerWeight: rest.dosePerWeight,
          productActiveIngredientId: rest.productActiveIngredientId,
          startDate: rest.startDate,
          weight: rest.weight,
          platformId,
          status,
          customerId: customer.id,
          endDate,
        },
      });

      await this.txHost.tx.clinicServiceDoseLog.create({
        data: {
          platformId,
          creatorType: CreatorType.STAFF,
          creatorId: creatorInfo.creatorId,
          creatorName: creatorInfo.creatorName,
          creatorTitleId: creatorInfo.creatorTitleIds[0],
          doseId: treatmentDose.id,
          content: [
            'Bắt đầu tổng liều\n',
            `Cân nặng: ${treatmentDose.weight}kg\n`,
            `Liều tích lũy: ${treatmentDose.dosePerWeight}mg/kg\n`,
            `Ngày bắt đầu: ${moment(treatmentDose.startDate).tz(TIMEZONE_VN).format('DD/MM/YYYY')}`,
          ].filter(Boolean).join(''),
          createdAt: new Date(),
        },
      });

      if (status === TreatmentDoseStatus.COMPLETED) {
        await this.txHost.tx.clinicServiceDoseLog.create({
          data: {
            platformId,
            creatorType: CreatorType.SYSTEM,
            doseId: treatmentDose.id,
            content: 'Kết thúc tổng liều',
            createdAt: new Date(Date.now() + 1000),
          },
        });
      }

      return treatmentDose;
    });

    if (status === TreatmentDoseStatus.ACTIVE && moment().isAfter(moment(result.startDate).add(90, 'days'))) {
      const treatmentDoses = await this.findTreatmentDoses(platformId, { treatmentDoseIds: [result.id], customerIds: [customerId] });

      await this.checkAndCompleteOverdose({
        basicTreatmentDoseIds: [result.id],
        completeDoses: treatmentDoses,
        platformId,
      });
    }

    return result;
  }

  async update(
    platformId: number,
    id: number,
    data: UpdateTreatmentDoseParams,
    creatorInfo: CreatorInfo,
  ) {
    let status: TreatmentDoseStatus = TreatmentDoseStatus.ACTIVE;
    let endDate = null;

    const treatmentDoseExistence = await this.treatmentDoseRepository.findById(platformId, id);
    if (!treatmentDoseExistence) {
      throw new BaseException(Errors.CLINIC.TREATMENT_DOSE_NOT_FOUND);
    }

    const productActiveIngredientExistence = await this.categoryRepository.checkCategoriesExistence([data.productActiveIngredientId], platformId, CategoryType.product_active_ingredient);
    if (!productActiveIngredientExistence) {
      throw new BaseException(Errors.CLINIC.PRODUCT_ACTIVE_INGREDIENT_NOT_FOUND);
    }

    const visit = await this.findFirstVisitReachingTargetDose(
      platformId,
      data.productActiveIngredientId,
      treatmentDoseExistence.customerId,
      treatmentDoseExistence.startDate,
      data.dosePerWeight * data.weight,
    );

    if (visit?.visitId) {
      status = TreatmentDoseStatus.COMPLETED;
      endDate = visit.followUpDate;
    }

    return this.txHost.withTransaction(async () => {
      const treatmentDose = await this.txHost.tx.clinicServiceTreatmentDose.update({
        where: { id },
        data: {
          weight: data.weight,
          dosePerWeight: data.dosePerWeight,
          productActiveIngredientId: data.productActiveIngredientId,
          status,
          endDate,
        },
      });

      await this.txHost.tx.clinicServiceDoseLog.create({
        data: {
          platformId,
          creatorType: CreatorType.STAFF,
          creatorId: creatorInfo.creatorId,
          creatorName: creatorInfo.creatorName,
          creatorTitleId: creatorInfo.creatorTitleIds[0],
          doseId: treatmentDose.id,
          content: [
            'Điều chỉnh liều thuốc\n',
            data.productActiveIngredientId !== treatmentDoseExistence.productActiveIngredientId
              ? `Từ ${treatmentDoseExistence.productActiveIngredientId} -> ${data.productActiveIngredientId}\n`
              : '',
            data.dosePerWeight !== treatmentDoseExistence.dosePerWeight
              ? `Từ ${treatmentDoseExistence.dosePerWeight}mg/kg -> ${data.dosePerWeight}mg/kg\n`
              : '',
            data.weight !== treatmentDoseExistence.weight
              ? `Từ ${treatmentDoseExistence.weight}kg -> ${data.weight}kg\n`
              : '',
            `Lý do điều chỉnh: ${data.reason}`,
          ].filter(Boolean).join(''),
        },
      });

      if (status === TreatmentDoseStatus.COMPLETED) {
        await this.txHost.tx.clinicServiceDoseLog.create({
          data: {
            platformId,
            creatorType: CreatorType.SYSTEM,
            doseId: treatmentDose.id,
            content: 'Kết thúc tổng liều',
          },
        });
      }

      return treatmentDose;
    });
  }

  async complete(
    platformId: number,
    id: number,
    creatorInfo: CreatorInfo,
  ) {
    let status: TreatmentDoseStatus = TreatmentDoseStatus.ACTIVE;
    let endDate = null;

    const treatmentDoseExistence = await this.treatmentDoseRepository.findById(platformId, id);

    if (!treatmentDoseExistence) {
      throw new BaseException(Errors.CLINIC.TREATMENT_DOSE_NOT_FOUND);
    }

    const treatmentDose = (await this.findTreatmentDoses(platformId, { treatmentDoseIds: [id], customerIds: [treatmentDoseExistence.customerId] }))[0];

    if (treatmentDose.status === TreatmentDoseStatus.COMPLETED) {
      throw new BaseException(Errors.CLINIC.TREATMENT_DOSE_ALREADY_COMPLETED);
    }

    const daysUntilEnd = moment()
      .tz(TIMEZONE_VN)
      .startOf('day')
      .diff(
        moment(treatmentDose.expectedEndDate).tz(TIMEZONE_VN).startOf('day'),
        'days',
      );

    if (treatmentDose.status === TreatmentDoseStatus.ACTIVE && daysUntilEnd) {
      const visit = await this.findFirstVisitReachingTargetDose(
        platformId,
        treatmentDose.productActiveIngredientId,
        treatmentDose.customerId,
        treatmentDose.startDate,
        treatmentDose.dosePerWeight * treatmentDose.weight,
      );
      if (visit?.visitId) {
        status = TreatmentDoseStatus.COMPLETED;
        endDate = visit.followUpDate;
      }
    }

    return this.txHost.withTransaction(async () => {
      if (treatmentDose.status === TreatmentDoseStatus.PAUSED) {
        const activeDoses = await this.txHost.tx.clinicServiceTreatmentDose.findMany({
          where: {
            customerId: treatmentDose.customerId,
            productActiveIngredientId: treatmentDose.productActiveIngredientId,
            status: TreatmentDoseStatus.ACTIVE,
            id: { not: id },
          },
          select: {
            id: true,
          },
        });

        await this.txHost.tx.clinicServiceTreatmentDose.updateMany({
          where: {
            customerId: treatmentDose.customerId,
            productActiveIngredientId: treatmentDose.productActiveIngredientId,
            status: TreatmentDoseStatus.ACTIVE,
          },
          data: { status: TreatmentDoseStatus.PAUSED, endDate: new Date() },
        });

        const treatmentDoseUpdated = await this.txHost.tx.clinicServiceTreatmentDose.update({
          where: { id },
          data: { status: TreatmentDoseStatus.ACTIVE, endDate: null },
        });

        await this.txHost.tx.clinicServiceDoseLog.create({
          data: {
            platformId,
            creatorType: CreatorType.STAFF,
            creatorId: creatorInfo.creatorId,
            creatorName: creatorInfo.creatorName,
            creatorTitleId: creatorInfo.creatorTitleIds[0],
            doseId: treatmentDose.id,
            content: 'Tiếp tục tổng liều',
          },
        });

        // eslint-disable-next-line no-restricted-syntax
        for (const dose of activeDoses) {
          if (dose.id !== treatmentDose.id) {
            await this.txHost.tx.clinicServiceDoseLog.create({
              data: {
                platformId,
                creatorType: CreatorType.SYSTEM,
                doseId: dose.id,
                content: 'Tạm dừng tổng liều',
              },
            });
          }
        }

        return treatmentDoseUpdated;
      }

      const treatmentDoseUpdated = await this.txHost.tx.clinicServiceTreatmentDose.update({
        where: { id },
        data: {
          status: (status === TreatmentDoseStatus.COMPLETED || daysUntilEnd >= 90)
            ? TreatmentDoseStatus.COMPLETED
            : TreatmentDoseStatus.PAUSED,
          endDate: status === TreatmentDoseStatus.COMPLETED
            ? endDate
            : (daysUntilEnd >= 90 && treatmentDose.expectedEndDate) || new Date(),
        },
      });

      await this.txHost.tx.clinicServiceDoseLog.create({
        data: {
          platformId,
          creatorType: CreatorType.STAFF,
          creatorId: creatorInfo.creatorId,
          creatorName: creatorInfo.creatorName,
          creatorTitleId: creatorInfo.creatorTitleIds[0],
          doseId: treatmentDose.id,
          content: 'Kết thúc tổng liều',
        },
      });

      return treatmentDoseUpdated;
    });
  }

  private calculateDailyDose(totalDose: number, startDate: Date, endDate: Date | null): number | null {
    if (!endDate) return null;

    const days = moment(endDate)
      .tz(TIMEZONE_VN)
      .startOf('day')
      .diff(
        moment(startDate)
          .tz(TIMEZONE_VN)
          .startOf('day'),
        'days',
      );

    if (days === 0) return Number(totalDose);

    return Number((totalDose / days).toFixed(1));
  }

  async findFirstVisitReachingTargetDose(platformId: number, productActiveIngredientId: number, customerId: number, date: Date, targetTotalAccumulatedDose: number) {
    const getListProductByActiveIngredientIdsBody = new GetListProductByActiveIngredientIdsRequest(
      {
        platformId,
        activeIngredientIds: [productActiveIngredientId],
      },
    );
    const getListProductByActiveIngredientIds = await this.productClient.getListProductByActiveIngredientIds(getListProductByActiveIngredientIdsBody);
    const { products } = new GetListProductByActiveIngredientIdsResponse(await firstValueFrom(getListProductByActiveIngredientIds));

    const visits = await this.visitRepository.getVisitsAfterDate(platformId, customerId, date);

    const findFirstVisitReachingAccumulatedDoseBody = new FindFirstVisitReachingAccumulatedDoseRequest(
      {
        visitIds: visits.map((visit) => visit.id),
        productAccumulatedDoses: products.map((product) => ({ productId: product.id, accumulatedDose: product.accumulatedDose })),
        targetTotalAccumulatedDose,
      },
    );
    const findFirstVisitReachingAccumulatedDose = this.orderClient.findFirstVisitReachingAccumulatedDose(findFirstVisitReachingAccumulatedDoseBody);
    const result = new FindFirstVisitReachingAccumulatedDoseResponse(await firstValueFrom(findFirstVisitReachingAccumulatedDose));

    if (result?.visitId && result?.visitId !== 0) {
      const getListFieldResponsesByReferenceCodeAndNameBody = new GetListFieldResponsesByReferenceCodeAndNameRequest(
        {
          platformId,
          referenceCodes: [result.visitId.toString()],
          fieldName: FIELDS.RE_EXAMINATION_DATE,
        },
      );
      const getListFieldResponsesByReferenceCodeAndName = this.formClient.getListFieldResponsesByReferenceCodeAndName(getListFieldResponsesByReferenceCodeAndNameBody);
      const { fieldResponses } = new GetListFieldResponsesByReferenceCodeAndNameResponse(await firstValueFrom(getListFieldResponsesByReferenceCodeAndName));

      const followUpDate = JSON.parse(fieldResponses[0].metadata || '{}')?.value ? new Date(JSON.parse(fieldResponses[0].metadata).value) : null;

      return {
        visitId: result.visitId,
        followUpDate,
      };
    }

    return null;
  }

  async findTreatmentDoses(platformId: number, filter: FilterTreatmentDoseParams) {
    const treatmentDoses = await this.treatmentDoseRepository.findTreatmentDoses(platformId, filter);

    const getListProductByActiveIngredientIdsBody = new GetListProductByActiveIngredientIdsRequest(
      {
        platformId,
        activeIngredientIds: filter.productActiveIngredientId ? [filter.productActiveIngredientId] : [],
      },
    );
    const getListProductByActiveIngredientIds = await this.productClient.getListProductByActiveIngredientIds(getListProductByActiveIngredientIdsBody);
    const { products } = new GetListProductByActiveIngredientIdsResponse(await firstValueFrom(getListProductByActiveIngredientIds));

    const getNetQuantityByCustomerAndProductsBody = new GetNetQuantityByCustomerAndProductsRequest(
      {
        customerIds: filter.customerIds,
        productIds: products.map((product) => product.id),
      },
    );
    const getNetQuantityByCustomerAndProducts = this.orderClient.getNetQuantityByCustomerAndProducts(getNetQuantityByCustomerAndProductsBody);
    const { productNetQuantities: orders } = new GetNetQuantityByCustomerAndProductsResponse(await firstValueFrom(getNetQuantityByCustomerAndProducts));
    const groupedOrderMap = new Map<number, typeof orders>();

    // eslint-disable-next-line no-restricted-syntax
    for (const order of orders) {
      const current = groupedOrderMap.get(order.customerId) || [];
      current.push(order);
      groupedOrderMap.set(order.customerId, current);
    }

    const visitIds = [...new Set(orders.map((order) => order.visitId))];

    const prescriptionCodes = [...new Set(orders.map((order) => order.referenceCode))];

    const prescriptions = await this.prescriptionsRepository.getPrescriptionsByCodes(prescriptionCodes);

    const getListFieldResponsesByReferenceCodeAndNameBody = new GetListFieldResponsesByReferenceCodeAndNameRequest(
      {
        platformId,
        referenceCodes: visitIds.map((visitId) => visitId.toString()),
        fieldName: FIELDS.RE_EXAMINATION_DATE,
      },
    );
    const getListFieldResponsesByReferenceCodeAndName = this.formClient.getListFieldResponsesByReferenceCodeAndName(getListFieldResponsesByReferenceCodeAndNameBody);
    const { fieldResponses } = new GetListFieldResponsesByReferenceCodeAndNameResponse(await firstValueFrom(getListFieldResponsesByReferenceCodeAndName));

    const result = treatmentDoses
      .map((dose) => {
        try {
          const orderGroup = groupedOrderMap.get(dose.customerId)
            ?.filter((order) => moment(new Date(order.createdAt)).isSameOrAfter(moment(dose.startDate)) &&
              (!dose.endDate || moment(new Date(order.createdAt)).isSameOrBefore(moment(dose.endDate))))
            ?.reduce((grouped, order) => {
              const date = moment(new Date(order.createdAt)).tz(TIMEZONE_VN).startOf('day').format('YYYY-MM-DD');
              const groupKey = `${order.referenceCode}_${date}`;
              const fieldResponse = fieldResponses.find((item) => item.response.referenceCode === order.visitId.toString());
              const product = products.find((item) => item.id === order.productId);
              const accumulatedDose = (product?.accumulatedDose ?? 0) * order.quantity;
              const meta = fieldResponse?.metadata ? JSON.parse(fieldResponse.metadata) : {};
              const followUpDate = meta?.value ? new Date(meta.value) : null;
              const prescription = prescriptions.find((item) => item.code === order.referenceCode);
              const prescriptionItem = prescription?.items.find((item) => item.productId === order.productId);

              const toSafeNumber = (value: any): number => {
                if (value === undefined || value === null) return 0;
                const parsed = Number(value);
                return !Number.isNaN(parsed) ? parsed : 0;
              };

              const morningDosage = toSafeNumber(prescriptionItem?.morningDosage);
              const afternoonDosage = toSafeNumber(prescriptionItem?.afternoonDosage);
              const eveningDosage = toSafeNumber(prescriptionItem?.eveningDosage);
              const noonDosage = toSafeNumber(prescriptionItem?.noonDosage);
              const usageDaysPerPeriod = toSafeNumber(prescriptionItem?.usageDaysPerPeriod);

              const periodMultiplier = prescriptionItem?.usagePeriodUnit === UsagePeriodUnit.WEEK ? 7 : 30;
              const totalDosePerDay = morningDosage + afternoonDosage + eveningDosage + noonDosage;

              let usedDays = 0;
              if (totalDosePerDay > 0) {
                usedDays = (order.quantity * periodMultiplier) / (totalDosePerDay * usageDaysPerPeriod);
              }

              if (!grouped[groupKey]) {
                grouped[groupKey] = {
                  createdAt: moment(new Date(date)).toDate(),
                  followUpDate,
                  accumulatedDose,
                  referenceCode: order.referenceCode,
                  quantity: order.quantity,
                  maxUsedDays: Math.floor(usedDays),
                  productsUsedDays: { [order.productId]: usedDays },
                  endDate: totalDosePerDay === 0 ? null : moment(new Date(order.createdAt)).add(Math.floor(usedDays), 'days').toDate(),
                };
              } else {
                grouped[groupKey].quantity += order.quantity;
                grouped[groupKey].accumulatedDose += accumulatedDose;
                if (!grouped[groupKey].productsUsedDays) {
                  grouped[groupKey].productsUsedDays = {};
                }
                const currentProductUsedDays = grouped[groupKey].productsUsedDays[order.productId] || 0;
                grouped[groupKey].productsUsedDays[order.productId] = currentProductUsedDays + usedDays;
                const maxUsedDays = Math.floor(Math.max(
                  ...Object.values(grouped[groupKey].productsUsedDays).map((days) => Number(days)),
                ));
                grouped[groupKey].maxUsedDays = maxUsedDays;
                grouped[groupKey].endDate = maxUsedDays === 0 ? null : moment(new Date(order.createdAt)).add(maxUsedDays, 'days').toDate();
              }

              return grouped;
            }, {});

          const orderMapping = Object.values(orderGroup || {});

          const doseOrder = orderMapping
            .map((order: {
              createdAt: Date;
              followUpDate: Date;
              accumulatedDose: number;
              endDate: Date;
            }, index, sortedOrders) => {
              const currentDailyDose = this.calculateDailyDose(order.accumulatedDose, order.createdAt, order.endDate);

              let dailyDoseChange = null;
              if (index > 0 && currentDailyDose) {
                const previousOrder = sortedOrders[index - 1] as {
                  createdAt: Date;
                  followUpDate: Date;
                  accumulatedDose: number;
                  endDate: Date;
                };
                const previousDailyDose = this.calculateDailyDose(
                  previousOrder.accumulatedDose,
                  previousOrder.createdAt,
                  previousOrder.endDate,
                );

                if (previousDailyDose) {
                  dailyDoseChange = Number((currentDailyDose - previousDailyDose).toFixed(2));
                }
              }

              return {
                createdAt: order.createdAt,
                followUpDate: order.followUpDate,
                accumulatedDose: order.accumulatedDose,
                endDate: order.endDate,
                dailyDose: currentDailyDose,
                dailyDoseChange,
              };
            });

          const totalAccumulatedDose = doseOrder.reduce((sum, order) =>
            sum + Number(order.accumulatedDose), 0);

          const targetDose = dose.dosePerWeight * dose.weight;
          const remainingAccumulatedDose = Math.max(0, targetDose - totalAccumulatedDose);

          let expectedEndDate = null;
          if (doseOrder.length > 0) {
            const lastOrder = doseOrder[doseOrder.length - 1];
            if (lastOrder.endDate && lastOrder.dailyDose && lastOrder.dailyDose > 0) {
              expectedEndDate = moment(lastOrder.endDate).add(Math.floor(remainingAccumulatedDose / lastOrder.dailyDose), 'days').toDate();
            }
          }

          return {
            ...dose,
            visits: doseOrder,
            remainingAccumulatedDose,
            expectedEndDate,
          };
        } catch (error) {
          // eslint-disable-next-line no-console
          console.log(error);
          return null;
        }
      });
    return result.filter(Boolean);
  }

  async findTreatmentDose(platformId: number, id: number) {
    const treatmentDose = await this.treatmentDoseRepository.findById(platformId, id);
    if (!treatmentDose) {
      throw new BaseException(Errors.CLINIC.TREATMENT_DOSE_NOT_FOUND);
    }
    return treatmentDose;
  }

  async syncTreatmentDoseCompletionStatus(platformId: number, dateToCalculate?: Date) {
    const now = moment().tz(TIMEZONE_VN);
    const date = dateToCalculate ? moment(dateToCalculate).tz(TIMEZONE_VN) : now;

    const { products } = new GetListProductByActiveIngredientIdsResponse(
      await firstValueFrom(
        this.productClient.getListProductByActiveIngredientIds(
          new GetListProductByActiveIngredientIdsRequest({ platformId, activeIngredientIds: [] }),
        ),
      ),
    );
    const productIds = [...new Set(products.map((p) => p.id))];
    if (!productIds.length) return true;

    const { productVisits } = new GetQuantityProductOfVisitResponse(
      await firstValueFrom(
        this.orderClient.getQuantityProductOfVisit(
          new GetQuantityProductOfVisitRequest({
            platformId,
            from: date.clone().startOf('day').toISOString(),
            to: date.clone().endOf('day').toISOString(),
            productIds,
          }),
        ),
      ),
    );
    const visitIds = [...new Set(productVisits.map((v) => v.visitId))];
    if (!visitIds.length) return true;

    const basicTreatmentDoses = await this.treatmentDoseRepository.findTreatmentDoses(platformId, {
      statuses: [TreatmentDoseStatus.ACTIVE, TreatmentDoseStatus.PAUSED],
    }, true);
    if (!basicTreatmentDoses.length) return true;

    const completeDoses = await this.findTreatmentDoses(platformId, {
      treatmentDoseIds: basicTreatmentDoses.map((d) => d.id),
      customerIds: [...new Set(basicTreatmentDoses.map((d) => d.customerId))],
    });

    await this.checkAndCompleteOverdose({
      basicTreatmentDoseIds: basicTreatmentDoses.map((d) => d.id),
      completeDoses,
      platformId,
      now,
    });

    return true;
  }

  async checkAndCompleteOverdose({
    basicTreatmentDoseIds,
    completeDoses,
    platformId,
    now = moment(),
  }: {
    basicTreatmentDoseIds: number[];
    completeDoses: Dose[];
    platformId: number;
    now?: moment.Moment;
  }) {
    const completeDoseMap = new Map(completeDoses.map((d) => [d.id, d]));

    // eslint-disable-next-line no-restricted-syntax
    for (const basicDoseId of basicTreatmentDoseIds) {
      const completeDose = completeDoseMap.get(basicDoseId);
      // eslint-disable-next-line no-continue
      if (!completeDose) continue;

      const totalAccumulatedDose = completeDose.visits.reduce(
        (sum, visit) => sum + Number(visit.accumulatedDose),
        0,
      );

      const maxDose = completeDose.dosePerWeight * completeDose.weight;
      const isOverdose = totalAccumulatedDose >= maxDose;

      const isOverdue =
        completeDose.expectedEndDate &&
        now.isAfter(moment(completeDose.expectedEndDate).add(90, 'days'));

      if (isOverdose || isOverdue) {
        try {
          await this.txHost.withTransaction(async () => {
            await this.txHost.tx.clinicServiceTreatmentDose.update({
              where: { id: completeDose.id },
              data: {
                status: TreatmentDoseStatus.COMPLETED,
                endDate: completeDose.expectedEndDate,
              },
            });

            await this.txHost.tx.clinicServiceDoseLog.create({
              data: {
                platformId,
                creatorType: CreatorType.SYSTEM,
                doseId: completeDose.id,
                content: 'Kết thúc tổng liều',
              },
            });
          });
        } catch (error) {
          // eslint-disable-next-line no-
          console.error(
            `Failed to complete dose for doseId ${completeDose.id}:`,
            error,
          );
        }
      }
    }
  }

  async findVisitDateWithTreatmentDose(platformId: number, customerId: number, productActiveIngredientId: number) {
    const today = moment().tz(TIMEZONE_VN).format('DD/MM/YYYY');
    const getListProductByActiveIngredientIdsBody = new GetListProductByActiveIngredientIdsRequest({
      platformId,
      activeIngredientIds: [productActiveIngredientId],
    });
    const getListProductByActiveIngredientIds = this.productClient.getListProductByActiveIngredientIds(getListProductByActiveIngredientIdsBody);
    const { products } = new GetListProductByActiveIngredientIdsResponse(await firstValueFrom(getListProductByActiveIngredientIds));
    if (!products.length) {
      return [today];
    }
    const productIds = [...new Set(products.map((product) => product.id))];
    const results = await this.visitRepository.findDistinctVisitDatesByIds(customerId, productIds);

    const uniqueVisitDates = [...new Set(results.map((visit) => moment(visit.paymentDate).format('DD/MM/YYYY')))];

    if (!uniqueVisitDates.includes(today)) {
      uniqueVisitDates.unshift(today);
    }

    return uniqueVisitDates;
  }
}
