import {
  COMMON_CONSTANT,
  Errors,
  FIELDS,
  FORMS,
  MOBILE_USERS_TITLE_NAME,
  TITLES,
  UOM,
} from '@n-constants';
import { CACHE_CONSTANT } from '@n-constants/cache.constant';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { redisTopics } from '@n-constants/redis-topic.constant';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import {
  FindStaffByIdRequest, FindStaffByIdResponse, GetQRCodeTokenRequest, GetQRCodeTokenResponse,
} from '@n-protos/gen/src/protos/auth-services_pb';
import {
  CreateComplaintForLongWaitRequest, CreateComplaintForLongWaitResponse, GetListComplaintByVisitIdsRequest,
  GetListComplaintByVisitIdsResponse,
} from '@n-protos/gen/src/protos/complaint-services_pb';
import {
  FindCustomerByIdRequest,
  FindCustomerByIdResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import {
  GetListFieldResponsesByReferenceCodeAndNameRequest, GetListFieldResponsesByReferenceCodeAndNameResponse,
  GetListFormResponsesByReferenceCodesRequest,
  GetListFormResponsesByReferenceCodesResponse,
  GetListFormResponsesByReferenceCodesResponse_FormResponse,
} from '@n-protos/gen/src/protos/form-services_pb';
import {
  GetListOrderItemsByVisitIdsRequest,
  GetListOrderItemsByVisitIdsResponse,
  GetListTotalAmountInOrdersByListVisitIdRequest,
  GetListTotalAmountInOrdersByListVisitIdResponse,
} from '@n-protos/gen/src/protos/order-services_pb';
import {
  GetAppointmentByIdRequest, GetAppointmentByIdResponse, MarkAsArrivedRequest, MarkAsArrivedResponse,
} from '@n-protos/gen/src/protos/schedule-services_pb';
import {
  allRecordsCondition, isJsonString, makePaginationResponse, maskString,
} from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc, type ClientProxy } from '@nestjs/microservices';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
  AppointmentStatus,
  CategoryType,
  FormType,
  ImageType,
  OrderType,
  Prisma,
  VisitMovementStatus,
  VisitType,
} from '@prisma/client';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { GetProductServiceTitlesRequest, GetProductServiceTitlesResponse } from '@n-protos/gen/src/protos/category-services_pb';
import { GetVipServiceProductIdsRequest, GetVipServiceProductIdsResponse } from '@n-protos/gen/src/protos/report-services_pb';
import { FeatureFlagsService } from '@n-modules/shared-service/feature-flags/feature-flags.service';
import { CategoryRepository } from '../categories/category.repository';
import { ClinicServiceComplaintRepository } from '../complaints/complaint.repository';
import { FormResponseRepository } from '../form-response/form-response.repository';
import { CreateVisitedImageDto } from '../images/dto/create-img.dto';
import { VisitedImageRepository } from '../images/image.repository';
import { PrescriptionsRepository } from '../prescriptions/prescriptions.repository';
import { QueueRepository } from '../queues/queue.repository';
import { SocketConnectionGateway } from '../socket-connections/socket-connection.gateway';
import { CreateTestImageParams } from '../test-images/dto/create-img.dto';
import { TestImageRepository } from '../test-images/image.repository';
import { VisitMovementRepository } from '../visit-movements/visit-movement.repository';
import { VisitEventPayload } from '../visits-list/dto/event.dto';
import { CreateVisitComplaintDto } from './dto/create-complaint.dto';
import { CreateVisitParams } from './dto/create-visit.dto';
import { FilterVisitHistoriesDto } from './dto/filter-visit-histories.dto';
import { FilterVisitSummaryParams } from './dto/filter-visit-summary.dto';
import { UpdateStaffVisitMovementParams } from './dto/update-staff-visit-movement.dto';
import { UpdateTestCommentParam } from './dto/update-test-comment.dto';
import { UpdateVisitComplainStatusParam } from './dto/update-visit-complain-status';
import { UpdateVisitPeelTimeParams } from './dto/update-visit-peel-time.dto';
import { UpdateVisitParams } from './dto/update-visit.dto';
import { VisitRepository } from './visit.repository';
import { CustomerSocketService } from '../customer-socket/customer-socket.service';

export interface QueueRule {
  id: string;
  hasForm: boolean;
  minutes: string;
  withoutForm: boolean;
}

export type QueueRules = QueueRule[];

export const DEFAULT_QUEUE_RULE_MINUTES = 5;

const PROGRESS_FIELD_NAME = 'Tiến triển';

const VISIT_ACTIONS = {
  CREATE: {
    ACTION: (defaultQueueName: string) => `Tạo lượt đến -> (${defaultQueueName})`,
    ACTION_DETAIL: (creatorName: string) => `Người tạo: ${creatorName}`,
  },
  CLOSE: {
    ACTION: 'Kết thúc lượt đến',
    ACTION_DETAIL: (creatorName: string) => `Người kết thúc: ${creatorName}`,
  },
};

@Injectable()
export class VisitService implements OnModuleInit {
  private orderClient;

  private customerClient;

  private scheduleClient;

  private formClient;

  private authGrpcClient;

  private productClient;

  private complaintClient;

  private categoryClient;

  private reportClient;

  private readonly complaintLockTtlSeconds = 10;

  constructor(
    private readonly visitRepository: VisitRepository,
    private readonly visitMovementRepository: VisitMovementRepository,
    private readonly visitedImageRepository: VisitedImageRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly queueRepository: QueueRepository,
    private readonly prescriptionRepository: PrescriptionsRepository,
    private readonly testImageRepository: TestImageRepository,
    private readonly formResponseRepository: FormResponseRepository,
    private readonly complaintRepository: ClinicServiceComplaintRepository,
    private readonly socketGateway: SocketConnectionGateway,
    private readonly customerSocketService: CustomerSocketService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly featureFlags: FeatureFlagsService,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('SCHEDULE_GRPC_SERVICE') private readonly scheduleGrpc: ClientGrpc,
    @Inject('FORM_GRPC_SERVICE') private readonly formGrpc: ClientGrpc,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject('COMPLAINT_GRPC_SERVICE') private readonly complaintGrpc: ClientGrpc,
    @Inject('CATEGORY_GRPC_SERVICE') private readonly categoryGrpc: ClientGrpc,
    @Inject('REPORT_GRPC_SERVICE') private readonly reportGrpc: ClientGrpc,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Inject(InjectTokens.CLINIC_SERVICE) private readonly pubClient: ClientProxy,
  ) { }

  onModuleInit() {
    this.orderClient = this.orderGrpc.getService('OrderServices');
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.scheduleClient = this.scheduleGrpc.getService('ScheduleServices');
    this.formClient = this.formGrpc.getService('FormServices');
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    this.productClient = this.productGrpc.getService('ProductServices');
    this.complaintClient = this.complaintGrpc.getService('ComplaintServices');
    this.categoryClient = this.categoryGrpc.getService('CategoryServices');
    this.reportClient = this.reportGrpc.getService('ReportServices');
  }

  private generatePin() {
    const pinLength = COMMON_CONSTANT.PIN_LENGTH;
    const digits = '0123456789';

    const pinArray = Array.from({ length: pinLength }, () => digits[Math.floor(Math.random() * digits.length)]);
    return pinArray.join('');
  }

  private buildComplaintLockKey(platformId: number, visitId?: number | null, branchId?: number | null) {
    const visitKey = visitId ?? 'none';
    const branchKey = branchId ?? 'none';
    return `${CACHE_CONSTANT.CLINIC_COMPLAINT_LOCK}${platformId}:${visitKey}:${branchKey}`;
  }

  private async tryAcquireComplaintLock(lockKey: string): Promise<boolean> {
    const redisClient = this.getCacheRedisClient();
    if (redisClient?.set) {
      try {
        const result = await redisClient.set(lockKey, '1', { EX: this.complaintLockTtlSeconds, NX: true });
        return result === 'OK';
      } catch (error) {
        // fallback to cache-manager implementation
      }
    }

    const existing = await this.cacheManager.get(lockKey);
    if (existing) {
      return false;
    }

    await this.cacheManager.set(lockKey, '1', { ttl: this.complaintLockTtlSeconds });
    return true;
  }

  private async releaseComplaintLock(lockKey: string) {
    const redisClient = this.getCacheRedisClient();
    if (redisClient?.del) {
      try {
        await redisClient.del(lockKey);
        return;
      } catch (error) {
        // fallback to cache-manager implementation
      }
    }

    await this.cacheManager.del(lockKey);
  }

  private getCacheRedisClient() {
    const store = this.cacheManager?.store as unknown as { getClient?: () => any };
    if (store && typeof store.getClient === 'function') {
      return store.getClient();
    }
    return null;
  }

  private async hasDoctorTitleByProductService(platformId: number, productServiceId: number) {
    try {
      const getProductServiceTitlesRequest = new GetProductServiceTitlesRequest({
        platformId,
        productServiceId,
      });

      const response = await firstValueFrom(
        this.categoryClient.getProductServiceTitles(getProductServiceTitlesRequest),
      );

      const { productServiceTitles } = new GetProductServiceTitlesResponse(response);
      return productServiceTitles.some(
        (item) => item.title?.name?.toLowerCase().includes('bác sĩ'),
      );
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error getting product service titles:', error);
      return false;
    }
  }

  async hasVipServiceProductsInPrescription(platformId: number, visitId: number): Promise<boolean> {
    const vipServiceTypeIds = [1, 5, 6];
    const getVipProductIdsRequest = new GetVipServiceProductIdsRequest({
      platformId,
      vipServiceTypeIds,
    });
    const getVipProductIdsResponse = new GetVipServiceProductIdsResponse(
      await firstValueFrom(this.reportClient.getVipServiceProductIds(getVipProductIdsRequest)),
    );
    const vipProductIds = getVipProductIdsResponse.productIds ?? [];
    if (!vipProductIds.length) return false;

    const prescription = await this.prescriptionRepository.findByVisitId(platformId, visitId, true);
    const items = Array.isArray(prescription?.items) ? (prescription.items) : [];

    if (!items.length) return false;

    return items.some((item) => vipProductIds.includes(item.productId));
  }

  async checkVisitType(platformId: number, visitId: number): Promise<VisitType> {
    const visit = await this.visitRepository.getOne(platformId, visitId);

    const hasDoctorTitle = await this.hasDoctorTitleByProductService(platformId, visit.productServiceId);

    if (!hasDoctorTitle) return VisitType.REVISIT;

    const hasVipServiceProductsInPrescription = await this.hasVipServiceProductsInPrescription(platformId, visitId);

    if (hasVipServiceProductsInPrescription) return VisitType.PROCEDURE;

    if (visit.checkupCount === 0 || visit.checkupCount === 1) return VisitType.NEW;

    const visitMostRecent = await this.visitRepository.findMostRecentCheckupByCustomerId(platformId, visit.customerId, [visitId]);

    if (visitMostRecent) {
      const daysDiff = moment(visit.createdAt).diff(moment(visitMostRecent.createdAt), 'days');
      if (daysDiff >= 365) return VisitType.RETURN_AFTER_YEAR;
    }

    return VisitType.REVISIT;
  }

  async create(creatorUser: GetUserDto, data: CreateVisitParams) {
    const {
      platformId,
      name: creatorName,
    } = creatorUser;

    const {
      productServiceId, requestedDoctor, requestedNursing, branchId, appointmentStatus, ...rest
    } = data;
    let appointmentNote;

    // Check existence of branch category if provided
    const isExistBranch = await this.categoryRepository.checkCategoriesExistence(
      [branchId],
      platformId,
      CategoryType.branch,
    );
    if (!isExistBranch) {
      throw new BaseException(Errors.CLINIC.CATEGORY_NOT_FOUND);
    }

    if (productServiceId) {
      // Check existence of product service category if provided
      const isExistProductService = await this.categoryRepository.checkCategoriesExistence(
        [productServiceId],
        platformId,
        CategoryType.product_service,
      );
      if (!isExistProductService) {
        throw new BaseException(Errors.CLINIC.CATEGORY_NOT_FOUND);
      }
    }

    if (rest.referenceCode) {
      const getAppointmentByIdBody = new GetAppointmentByIdRequest(
        {
          platformId,
          appointmentId: Number(rest.referenceCode),
        },
      );
      const getAppointmentById = this.scheduleClient.getAppointmentById(getAppointmentByIdBody);
      const appointment = new GetAppointmentByIdResponse(
        await firstValueFrom(getAppointmentById),
      );
      if (appointment && appointmentStatus !== AppointmentStatus.NO_APPOINTMENT) {
        appointmentNote = appointment.result.note ?? undefined;
        const markAsArrivedBody = new MarkAsArrivedRequest(
          {
            platformId,
            appointmentId: Number(rest.referenceCode),
            arrivalTime: new Date().toISOString(),
          },
        );
        const markAsArrived = this.scheduleClient.markAsArrived(markAsArrivedBody);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const result = new MarkAsArrivedResponse( // eslint-disable-line no-unused-vars
          await firstValueFrom(markAsArrived),
        );
      }
    }

    const existMovement = await this.visitMovementRepository.getByCustomerId(platformId, rest.customerId);
    if (existMovement.length) {
      throw new BaseException(Errors.CLINIC.CUSTOMER_ACTIVE);
    }

    const requestedStaffData: Prisma.ClinicServiceRequestedStaffCreateManyVisitInput[] = [];

    // Check and map requested staffs if provided
    const titleIds = [];
    if (requestedDoctor) {
      titleIds.push(requestedDoctor.staffTitleId);

      requestedStaffData.push({
        platformId,
        ...requestedDoctor,
      });
    }

    if (requestedNursing) {
      titleIds.push(requestedNursing.staffTitleId);

      requestedStaffData.push({
        platformId,
        ...requestedNursing,
      });
    }

    // Check existence of title categories
    if (titleIds.length > 0) {
      const isExistTitles = await this.categoryRepository.checkCategoriesExistence(
        titleIds,
        platformId,
        CategoryType.title,
      );
      if (!isExistTitles) {
        throw new BaseException(Errors.CLINIC.CATEGORY_NOT_FOUND);
      }
    }

    const findCustomerByIdBody = new FindCustomerByIdRequest(
      {
        platformId,
        customerId: rest.customerId,
      },
    );

    const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(findCustomerById),
    );

    if (!customer) {
      throw new BaseException(Errors.CLINIC.CUSTOMER_NOT_FOUND);
    } else {
      rest.customerName = customer.name;
      rest.customerPhone = customer.phone;
    }

    const queueDefault = await this.queueRepository.getDefaultQueue(platformId, branchId);
    if (!queueDefault) {
      throw new BaseException(Errors.CLINIC.QUEUE_NOT_FOUND);
    }
    if (!queueDefault.isReceiving) {
      throw new BaseException(Errors.CLINIC.QUEUE_NOT_ACCEPTING_CUSTOMERS);
    }

    // Get the checkupCount from the most recent visit
    const lastCheckupCount = await this.visitRepository.countVisitsWithStaff(platformId, rest.customerId);
    const visitCount = await this.visitRepository.countVisitsByCustomerId(platformId, rest.customerId) + 1;

    // Check default form response
    const { customerFormIds, isDefaultFormResponse } = await this.formResponseRepository.checkFormDefaultCustomer(platformId, rest.customerId);

    // Add checkupCount to new visit creation data
    const visitData = {
      platformId,
      ...(productServiceId ? { productServiceId } : {}),
      appointmentStatus,
      appointmentNote,
      ...rest,
      branchId,
      pin: this.generatePin(),
      checkupCount: lastCheckupCount,
      visitCount,
      isInformationFormFilledV2: isDefaultFormResponse,
    };

    // Perform the transaction
    const visit = await this.txHost.withTransaction(async () => {
      const createdVisit = await this.visitRepository.create(
        visitData,
        {
          platformId,
          queueId: queueDefault.id,
        },
        requestedStaffData,
      );

      await this.formResponseRepository.updateReferenceCode(customerFormIds, createdVisit.id.toString());

      await this.visitRepository.createVisitMovementHistory({
        platformId,
        visitId: createdVisit.id,
        action: VISIT_ACTIONS.CREATE.ACTION(queueDefault.name),
        actionDetail: VISIT_ACTIONS.CREATE.ACTION_DETAIL(creatorName),
      });

      this.pubClient.emit<string, VisitEventPayload>(redisTopics.UPSERT_VISIT, {
        action: 'CREATE',
        data: {
          visitId: createdVisit.id,
          customerId: createdVisit.customerId,
          customerName: createdVisit.customerName,
          customerPhone: createdVisit.customerPhone,
          visitCount,
          branchId,
          createdAt: createdVisit.createdAt,
        },
      });

      return createdVisit;
    });

    const { visitMovements, ...others } = visit;

    // Send notification
    this.socketGateway.server.to(`branch_${branchId}`).emit('newVisit', {
      message: 'Success',
      data: {
        ...visitMovements[0],
        visit: others,
      },
    });

    const isEnabled = this.featureFlags.isEnabled('scan_qrcode_checkin');
    if (isEnabled) {
      // Check socket connection again before sending
      const isCustomerOnline = await this.customerSocketService.isCustomerOnline(others.customerId);
      if (isCustomerOnline) {
        const queueMovementStats = await this.visitMovementRepository.getQueueMovementStats(visitMovements[0].id);
        const { queueRules: rawQueueRules } = queueDefault as { queueRules?: unknown };
        const queueRules: QueueRules = (Array.isArray(rawQueueRules)
          ? rawQueueRules
          : []) as QueueRules;
        const ruleHasForm = queueRules.find((r: QueueRule) => r.hasForm === true);
        const ruleWithoutForm = queueRules.find((r: QueueRule) => r.withoutForm === true);
        const minutesHasForm = ruleHasForm ? (Number(ruleHasForm.minutes) || DEFAULT_QUEUE_RULE_MINUTES) : DEFAULT_QUEUE_RULE_MINUTES;
        const minutesWithoutForm = ruleWithoutForm ? (Number(ruleWithoutForm.minutes) || DEFAULT_QUEUE_RULE_MINUTES) : DEFAULT_QUEUE_RULE_MINUTES;
        const waitingTime = (minutesHasForm * (queueMovementStats.filledByPharmacistCount || 0))
          + (minutesWithoutForm * (queueMovementStats.notFilledByPharmacistCount || 0));

        this.customerSocketService.sendToCustomer(others.customerId, 'newVisit', {
          message: 'Success',
          data: {
            visitId: others.id,
            visitIndex: queueMovementStats.visitIndex,
            previousCountCustomer: queueMovementStats.count,
            waitingTime,
            branch: visit.branch,
            productService: visit.productService,
            requestedStaffs: visit.requestedStaffs,
            isInformationFormFilled: isDefaultFormResponse,
          },
        });
      }
    }

    return visit;
  }

  async update(visitId: number, platformId: number, data: UpdateVisitParams) {
    const {
      productServiceId, requestedDoctor, requestedNursing, branchId,
    } = data;

    const existingVisit = await this.visitRepository.getOne(platformId, visitId, {
      productService: true,
      requestedStaffs: {
        select: {
          id: true,
          staffId: true,
          staffName: true,
          staffPhone: true,
          staffTitle: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        where: {
          isActive: true,
        },
      },
      visitMovements: {
        where: {
          isActive: true,
        },
      },
    });

    if (!existingVisit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    // Check existence of product service category if provided
    if (productServiceId) {
      const isExistProductService = await this.categoryRepository.checkCategoriesExistence(
        [productServiceId],
        platformId,
        CategoryType.product_service,
      );
      if (!isExistProductService) {
        throw new BaseException(Errors.CLINIC.CATEGORY_NOT_FOUND);
      }
    }

    const requestedStaffData: Prisma.ClinicServiceRequestedStaffUncheckedCreateWithoutVisitInput[] = [];

    // Check and map requested staffs if provided
    const titleIds = [];
    if (requestedDoctor && !existingVisit.requestedStaffs?.some((staff) => staff.id === requestedDoctor.staffId)) {
      titleIds.push(requestedDoctor.staffTitleId);

      requestedStaffData.push({
        platformId,
        ...requestedDoctor,
      });
    }

    if (requestedNursing && !existingVisit.requestedStaffs?.some((staff) => staff.id === requestedNursing.staffId)) {
      titleIds.push(requestedNursing.staffTitleId);

      requestedStaffData.push({
        platformId,
        ...requestedNursing,
      });
    }

    // Check existence of title categories
    if (titleIds.length > 0) {
      const isExistTitles = await this.categoryRepository.checkCategoriesExistence(
        titleIds,
        platformId,
        CategoryType.title,
      );
      if (!isExistTitles) {
        throw new BaseException(Errors.CLINIC.CATEGORY_NOT_FOUND);
      }
    }

    // Perform the transaction
    const visit = await this.txHost.withTransaction(async () => {
      let updatedVisit = existingVisit;

      if (productServiceId !== existingVisit.productServiceId || !productServiceId) {
        const updatedData = await this.visitRepository.updateProductService(
          platformId,
          visitId,
          productServiceId,
        );
        updatedVisit = {
          ...updatedVisit,
          ...updatedData,
        };
      }

      const existingStaffIds = existingVisit.requestedStaffs.map((staff) => staff.staffId);

      const staffIdsToCreate = existingStaffIds.length === 0 ? requestedStaffData : requestedStaffData.filter((staff) => !existingStaffIds.includes(staff.staffId));
      const staffIdsToDelete = existingStaffIds.filter((staffId) => !requestedStaffData.some((staff) => staff.staffId === staffId));

      if (staffIdsToCreate.length > 0 || staffIdsToDelete.length > 0) {
        const updatedData = await this.visitRepository.updateRequestedStaff(
          platformId,
          visitId,
          staffIdsToCreate,
          staffIdsToDelete,
        );
        updatedVisit.requestedStaffs = updatedData.requestedStaffs;
      }

      return updatedVisit;
    });

    const { visitMovements, ...others } = visit;
    const visitMovement = visitMovements.find((movement: { isActive: any; }) => movement.isActive);

    const updatedVisit = { ...visitMovement, visit: others };
    // Send notification
    this.socketGateway.server.to(`branch_${branchId}`).emit('updateVisit', {
      message: 'Success',
      data: updatedVisit,
    });
    this.socketGateway.server.to(`queue_${visitMovement.queueId}`).emit('updateVisit', {
      message: 'Success',
      data: updatedVisit,
    });

    return updatedVisit;
  }

  async closeVisit(creatorUser: GetUserDto, visitId: number) {
    const updatedVisitSummary: VisitEventPayload = {
      action: 'UPDATE',
      data: {
        visitId,
      },
    };

    // Thực hiện đóng visit
    const result = await this.txHost.withTransaction(async () => {
      await this.visitRepository.createVisitMovementHistory({
        platformId: creatorUser.platformId,
        visitId,
        action: VISIT_ACTIONS.CLOSE.ACTION,
        actionDetail: VISIT_ACTIONS.CLOSE.ACTION_DETAIL(creatorUser.name),
      });

      const closeVisit = await this.visitRepository.close(creatorUser.platformId, visitId);

      if (closeVisit.staffId) {
        await this.visitRepository.incrementCheckupCount(creatorUser.platformId, visitId);
      }

      return closeVisit;
    });

    if (result.staffId) updatedVisitSummary.data.doctorId = result.staffId;
    if (result.staffName) updatedVisitSummary.data.doctorName = result.staffName;
    if (result.cashierStaffId) updatedVisitSummary.data.cashierId = result.cashierStaffId;
    if (result.cashierStaffName) updatedVisitSummary.data.cashierName = result.cashierStaffName;
    if (result.visitCount >= 0) updatedVisitSummary.data.visitCount = result.visitCount;

    // Tìm đơn thuốc (nếu có)
    const prescription = await this.prescriptionRepository.findByVisitId(
      creatorUser.platformId,
      visitId,
      true,
    );

    // Lấy thông tin y tá phục vụ nếu có
    const titles = await this.categoryRepository.findCategoryByName(
      creatorUser.platformId,
      [TITLES.NURSE, TITLES.NURSE_CHIEF],
      CategoryType.title,
    );

    if (titles.length) {
      const staffs = await this.visitMovementRepository.getVisitMovements({
        where: {
          visitId,
          platformId: creatorUser.platformId,
          servedStaffTitleId: {
            in: titles.map((i) => i.id),
          },
          ...allRecordsCondition,
        },
      });

      if (staffs.length) {
        updatedVisitSummary.data.nurses = staffs.map((i) => ({
          id: i.servedStaffId,
          name: i.servedStaffName,
        }));
      }
    }

    // Nếu không có đơn thuốc, vẫn thực hiện đóng visit và emit updatedVisitSummary
    if (prescription) {
      // Lấy danh sách sản phẩm đơn thuốc dạng viên (pill)
      const listItems = await this.prescriptionRepository.findByPrescriptionId(
        creatorUser.platformId,
        prescription.id,
      );

      updatedVisitSummary.data.prescriptionItems = listItems
        .filter((item) => item?.uomName === UOM.PILL)
        .map((item) => item.productName);
    }

    // update visitType
    const visitType = await this.checkVisitType(creatorUser.platformId, visitId);
    await this.visitRepository.updateVisitType(creatorUser.platformId, visitId, visitType);

    // Emit event cuối cùng
    this.pubClient.emit<string, VisitEventPayload>(redisTopics.UPSERT_VISIT, updatedVisitSummary);

    const isCustomerOnline = await this.customerSocketService.isCustomerOnline(result.customerId);
    if (isCustomerOnline) {
      this.customerSocketService.sendToCustomer(result.customerId, 'closeVisit', {
        message: 'Success',
        data: {
          visitId: result.id,
          isClosedVisit: true,
        },
      });
    }

    return result;
  }

  async getListVisitHistories(platformId: number, customerId: number, query: FilterVisitHistoriesDto) {
    const offset = query.page && query.pageSize ? (query.page - 1) * query.pageSize : undefined;
    const limit = query.pageSize ? query.pageSize : undefined;

    const count = await this.visitRepository.countVisitHistories(platformId, customerId);

    if (count === 0) {
      return {
        count,
        result: [],
      };
    }

    const visitHistories = await this.visitRepository.getVisitHistories(platformId, customerId, false, offset, limit);

    if (visitHistories.length === 0) {
      return {
        count,
        result: [],
      };
    }

    const listVisitHistoryIds = visitHistories.map((visit) => visit.id);

    const result = [];
    try {
      let orderAmounts = [];

      // const listPrescriptionCode = visitHistories?.filter((visit) => visit.ClinicServicePrescription.length > 0).map((visit) => visit?.ClinicServicePrescription?.[0]?.code);

      const prescriptions = await this.prescriptionRepository.findByVisitIds(platformId, listVisitHistoryIds);

      // if (listVisitHistoryIds.length !== 0) {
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
      // }

      orderAmounts = orderAmounts.map((orderAmount) => {
        if (orderAmount.orderType === OrderType.SOR) {
          const orderReferenceCode = orderAmounts.find((item) => item.code === orderAmount.referenceCode)?.referenceCode;

          return {
            ...orderAmount,
            referenceCode: orderReferenceCode,
          };
        }
        return orderAmount;
      });

      const getFieldResponsesByReferenceCodeAndNameBody = new GetListFieldResponsesByReferenceCodeAndNameRequest({
        platformId,
        referenceCodes: listVisitHistoryIds.map((visitId) => visitId.toString()),
        fieldName: PROGRESS_FIELD_NAME,
      });
      const getFieldResponsesByReferenceCodeAndName = this.formClient.getListFieldResponsesByReferenceCodeAndName(getFieldResponsesByReferenceCodeAndNameBody);
      const { fieldResponses } = new GetListFieldResponsesByReferenceCodeAndNameResponse(await firstValueFrom(getFieldResponsesByReferenceCodeAndName));

      const getListComplaintByVisitIdsBody = new GetListComplaintByVisitIdsRequest({
        platformId,
        visitIds: listVisitHistoryIds,
      });
      const getListComplaintByVisitIds = this.complaintClient.getListComplaintByVisitIds(getListComplaintByVisitIdsBody);
      const { complaints } = new GetListComplaintByVisitIdsResponse(await firstValueFrom(getListComplaintByVisitIds));

      visitHistories?.forEach((visit) => {
        const totalAmount = orderAmounts
          ?.filter(
            (orderAmount) => orderAmount.visitId === visit.id,
          )?.reduce((acc, cur) => acc + Number(cur.totalAmount) * (cur.orderType === OrderType.SO ? 1 : -1), 0);

        result.push({
          ...visit,
          orders: orderAmounts.filter((orderAmount) => orderAmount.visitId === visit.id).map((item) => ({
            ...item,
            createdByName: prescriptions?.find((prescription) => prescription.code === item.referenceCode)?.createdByName || '',
          })),
          totalAmount,
          createdByName: prescriptions?.find((prescription) => prescription.visitId === visit.id)?.createdByName || '',
          fieldResponses: fieldResponses
            .filter((fieldResponse) => fieldResponse.response.referenceCode === visit.id.toString())
            .map((fieldResponse) => ({
              ...fieldResponse,
              metadata: JSON.parse(fieldResponse.metadata),
            })),
          complaints: complaints.filter((complaint) => complaint.visitId === visit.id),
        });
      });
    } catch (error) {
      throw new BaseException(Errors.ORDER.GET_TOTAL_AMOUNT_FAILED);
    }

    return {
      count,
      result,
    };
  }

  async serving(visitId: number, user: GetUserDto) {
    const {
      platformId, id, phone, name, titleIds,
    } = user;
    const movement = await this.visitMovementRepository.getOneByVisitId(platformId, visitId);
    if (!movement) {
      throw new BaseException(Errors.CLINIC.VISIT_MOVEMENT_NOT_FOUND);
    }

    const newMovement = await this.visitMovementRepository.updateStatus(platformId, movement.id, {
      status: VisitMovementStatus.SERVING,
      servedStaffId: id,
      servedStaffName: name,
      servedStaffPhone: phone,
      servedStaffTitleId: titleIds[0],
      start: new Date(),
    });
    const { branchId } = newMovement.queue;
    // Send notification
    this.socketGateway.server.to(`branch_${branchId}`).emit('updateVisit', {
      message: 'Success',
      data: {
        ...newMovement,
      },
    });
    this.socketGateway.server.to(`queue_${newMovement.queueId}`).emit('updateVisit', {
      message: 'Success',
      data: {
        ...newMovement,
      },
    });

    const updatedVisitSummary: VisitEventPayload = {
      action: 'UPDATE',
      data: {
        visitId,
      },
    };

    // Lấy thông tin y tá phục vụ nếu có
    const titles = await this.categoryRepository.findCategoryByName(
      platformId,
      [TITLES.NURSE, TITLES.NURSE_CHIEF],
      CategoryType.title,
    );

    if (titles.length) {
      const staffs = await this.visitMovementRepository.getVisitMovements({
        where: {
          visitId,
          platformId,
          servedStaffTitleId: {
            in: titles.map((i) => i.id),
          },
          ...allRecordsCondition,
        },
      });

      if (staffs.length) {
        updatedVisitSummary.data.nurses = staffs.map((i) => ({
          id: i.servedStaffId,
          name: i.servedStaffName,
        }));

        // Emit event cuối cùng
        this.pubClient.emit<string, VisitEventPayload>(redisTopics.UPSERT_VISIT, updatedVisitSummary);
      }
    }

    return newMovement;
  }

  async printed(visitId: number, platformId: number, isPrinted: boolean) {
    const movement = await this.visitMovementRepository.getOneByVisitId(platformId, visitId);
    if (!movement) {
      throw new BaseException(Errors.CLINIC.VISIT_MOVEMENT_NOT_FOUND);
    }

    const newMovement = await this.visitMovementRepository.updateIsPrinted(platformId, movement.id, isPrinted);

    const { branchId } = newMovement.queue;
    // Send notification
    this.socketGateway.server.to(`branch_${branchId}`).emit('updateVisit', {
      message: 'Success',
      data: {
        ...newMovement,
      },
    });

    this.socketGateway.server.to(`queue_${newMovement.queueId}`).emit('updateVisit', {
      message: 'Success',
      data: {
        ...newMovement,
      },
    });
    return newMovement;
  }

  async updateCustomerPeelInteractionTime(platformId: number, visitId: number, data: UpdateVisitPeelTimeParams) {
    const existingVisit = await this.visitRepository.getOne(platformId, visitId);

    if (!existingVisit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    return this.visitRepository.updateCustomerPeelInteractionTime(platformId, visitId, data);
  }

  async findOne(platformId: number, visitId: number) {
    const visit = await this.visitRepository.getOne(platformId, visitId, {
      productService: true,
      requestedStaffs: {
        select: {
          id: true,
          staffId: true,
          staffName: true,
          staffPhone: true,
          staffTitle: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        where: {
          isActive: true,
        },
      },
    });

    if (!visit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    const getCustomerByIdBody = new FindCustomerByIdRequest(
      {
        platformId,
        customerId: visit.customerId,
      },
    );

    const getCustomerById = this.customerClient.findCustomerById(getCustomerByIdBody);

    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(getCustomerById),
    );

    let staffCurrentLegalName = '';

    if (visit?.staffId) {
      const findStaffByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [visit.staffId],
      });
      const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
      const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
      const staff = result.staffs[0];

      staffCurrentLegalName = staff.staffLegalName;
    }

    return {
      visit: {
        ...visit,
        staffCurrentLegalName,
      },
      customer: {
        id: customer.id,
        name: customer.name,
        phone: maskString('*', 3, customer.phone, 3),
        birth: customer.birth,
      },
    };
  }

  async getListVisitMovementsByVisitId(platformId: number, visitId: number) {
    const result = await this.visitMovementRepository.getListVisitMovementsByVisitId(platformId, visitId);
    return result;
  }

  async getImageByVisitedId(platformId: number, visitedId: number, type?: ImageType) {
    const result = await this.visitedImageRepository.getImageByVisitId(platformId, visitedId, type);
    return result;
  }

  async createImageByVisitedId(platformId: number, visitId: number, data: CreateVisitedImageDto[]) {
    const result = await this.visitedImageRepository.createImages(platformId, visitId, data);
    return result;
  }

  async deleteImageById(platformId: number, id: number) {
    const result = await this.visitedImageRepository.deleteImageById(platformId, id);
    return result;
  }

  async getAllVisitImagesByCustomerId(platformId: number, customerId: number) {
    const result = await this.visitRepository.getAllVisitImagesByCustomerId(platformId, customerId);
    return result;
  }

  async findMostRecentCheckupByCustomerId(platformId: number, customerId: number) {
    return this.visitRepository.findMostRecentCheckupByCustomerId(platformId, customerId);
  }

  async updateComplainStatus(platformId: number, visitId: number, data: UpdateVisitComplainStatusParam) {
    const existingVisit = await this.visitRepository.getOne(platformId, visitId);

    if (!existingVisit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    return this.visitRepository.updateComplainStatus(platformId, visitId, data);
  }

  async findVisitCountByCustomerIds(platformId: number, customerIds: number[]) {
    const result = await this.visitRepository.findVisitCountByCustomerIds(platformId, customerIds);

    const data = result.map((one) => ({
      customerId: one.customerId,
      count: one._count.id,
    }));

    return data;
  }

  async getCurrentVisitMovement(platformId: number, customerId: number) {
    return this.visitMovementRepository.getCurrentVisitMovement(platformId, customerId);
  }

  async updateStaffFromVisitMovement(platformId: number, id: number, data: UpdateStaffVisitMovementParams) {
    const found = await this.visitMovementRepository.getVisitMovement(platformId, id);

    if (!found) {
      throw new BaseException(Errors.CLINIC.VISIT_MOVEMENT_NOT_FOUND);
    }

    if (data.servedStaffId) {
      const findStaffByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [data.servedStaffId],
      });
      const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
      const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
      const staff = result.staffs[0];

      if (!staff) {
        throw new BaseException(Errors.CLINIC.STAFF_NOT_FOUND);
      }
    }

    if (data.servedStaffTitleId) {
      const isTitleExisted = await this.categoryRepository.checkCategoriesExistence([data.servedStaffTitleId], platformId, CategoryType.title);

      if (!isTitleExisted) {
        throw new BaseException(Errors.CLINIC.CATEGORY_NOT_FOUND);
      }
    }

    return this.visitMovementRepository.updateStaffVisitMovement(platformId, id, data);
  }

  async updateIsFormFilled(
    platformId: number,
    id: number,
    isFormFilled: boolean,
    type: FormType,
  ) {
    let visit;

    switch (type) {
      case FormType.CHECKUP_RESULT:
        visit = await this.visitRepository.updateIsCheckupFormFilled(platformId, id, isFormFilled);
        break;
      case FormType.CHECKUP_RESULT_V2:
        visit = await this.visitRepository.updateIsCheckupFormFilledV2(platformId, id, isFormFilled);
        break;
      case FormType.INFORMATION_COLLECTION:
        visit = await this.visitRepository.updateIsInformationFormFilled(platformId, id, isFormFilled);
        break;
      default:
        visit = await this.visitRepository.updateIsInformationFormFilledV2(platformId, id, isFormFilled);
        break;
    }

    return visit.id;
  }

  async updateStaff(platformId: number, id: number, staffId: number, staffName: string, staffLegalName: string) {
    const existingVisit = await this.visitRepository.getOne(platformId, id);

    if (!existingVisit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    return this.visitRepository.updateStaff(platformId, id, { staffId, staffName, staffLegalName });
  }

  async getListStaffVisit(platformId: number, visitId: number) {
    const result = await this.visitRepository.getListStaffVisit(platformId, visitId);

    const staffIds: number[] = [];

    if (result?.doctor) {
      staffIds.push(result?.doctor.staffId);
    }

    if (result?.pharmacists?.length) {
      staffIds.push(...result.pharmacists.map((pharmacist) => pharmacist.staffId));
    }

    if (result?.nurses?.length) {
      staffIds.push(...result.nurses.map((nurse) => nurse.staffId));
    }

    const findStaffByIdRequest = new FindStaffByIdRequest({
      platformId,
      staffIds,
    });
    const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
    const { staffs } = new FindStaffByIdResponse(await firstValueFrom(findStaffById));

    const doctor = staffs.find((staff) => staff.staffId === result?.doctor?.staffId);

    return {
      ...result,
      doctor: result?.doctor ? {
        staffId: doctor?.staffId,
        staffName: doctor?.staffName,
        staffTitleId: doctor?.staffTitleId,
        staffAvatarUrl: doctor?.staffAvatarUrl,
      } : null,
      pharmacists: result.pharmacists.map((item) => {
        const pharmacist = staffs.find((staff) => staff.staffId === item.staffId);

        return {
          staffId: item?.staffId,
          staffName: item?.staffName,
          staffTitleId: pharmacist?.staffTitleId,
          staffAvatarUrl: pharmacist?.staffAvatarUrl,
        };
      }),
      nurses: result.nurses.map((item) => {
        const nurse = staffs.find((staff) => staff.staffId === item.staffId);

        return {
          staffId: item?.staffId,
          staffName: item?.staffName,
          serviceUsage: item?.serviceUsage,
          staffTitleId: nurse?.staffTitleId,
          staffAvatarUrl: nurse?.staffAvatarUrl,
        };
      }),
    };
  }

  async getVisitDataByPin(pin: string) {
    const visit = await this.visitRepository.getVisitDataByPin(pin);

    if (!visit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    if (moment(visit.updatedAt).add(7, 'days').isBefore(moment())) {
      throw new BaseException(Errors.CLINIC.REVIEW_LINK_EXPIRED);
    }

    const getQRCodeTokenRequest = new GetQRCodeTokenRequest({
      platformId: visit.platformId,
      customerId: visit.customerId,
    });

    const getQRCodeToken = this.authGrpcClient.getQRCodeToken(getQRCodeTokenRequest);

    const result = new GetQRCodeTokenResponse(await firstValueFrom(getQRCodeToken));

    return {
      visitId: visit.id,
      token: result.qrCodeToken,
    };
  }

  async findLatestVisitByCustomerId(platformId: number, customerId: number) {
    return this.visitRepository.findLatestVisitByCustomerId(platformId, customerId);
  }

  async getListVisitsByCustomerId(platformId: number, customerId: number) {
    return this.visitRepository.getListVisitsByCustomerId(platformId, customerId);
  }

  async getListVisitsByCustomerIdSearchStaffName(
    platformId: number,
    customerId: number,
    filter: {
      titleName: string,
      titleIds: number[],
      searchStaffName: string,
      branchId: number,
    },
  ) {
    // Lấy danh sách visits với điều kiện tìm kiếm phù hợp
    const listVisits = await this.visitRepository.getListVisitsByCustomerIdSearchStaffName(
      platformId,
      customerId,
      filter,
    );

    let staffList = [];
    if (filter.titleName === MOBILE_USERS_TITLE_NAME.DOCTOR) {
      // Đối với Doctor: Lấy thông tin staff từ visit
      staffList = listVisits
        .filter((visit) => visit.staffId && visit.staffName) // Chỉ lấy những visit có staffId và staffName
        .map((visit) => ({
          staffId: visit.staffId,
          staffName: visit.staffName,
          date: visit.createdAt,
        }));
    } else {
      staffList = listVisits
        .flatMap((visit) =>
          visit.clinicServiceServiceUsage
            ?.map((usage) => ({
              staffId: usage.createdById,
              staffName: usage.createdByName,
              titleId: usage.createdByTitleId,
              date: visit?.createdAt,
            })));
    }

    // Lọc ra các staff duy nhất dựa trên staffId
    const uniqueStaffs = staffList.reduce((acc, current) => {
      const exists = acc.find((item) => item.staffId === current.staffId);
      if (!exists) {
        acc.push(current);
      }
      return acc;
    }, []);

    return uniqueStaffs;
  }

  async getListVisitIdHistoryByCustomerId(platformId: number, customerId: number) {
    return this.visitRepository.getListVisitIdHistoryByCustomerId(platformId, customerId);
  }

  async getVisitSummary(platformId: number, filter: FilterVisitSummaryParams) {
    const {
      group, status, customerId, page, pageSize, search,
    } = filter;

    const isFiltered = search || group || status;

    // list visits to query order items
    const listVisits = isFiltered ? await this.visitRepository.getVisitIdsByCustomerId(platformId, customerId) :
      await this.visitRepository.getVisitIdsByCustomerId(platformId, customerId, (page - 1) * pageSize, pageSize);

    if (listVisits.length === 0) {
      return makePaginationResponse([], filter.page, filter.pageSize, 0);
    }

    const getListOrderItemsByVisitIdsRequest = new GetListOrderItemsByVisitIdsRequest({
      platformId,
      visitIds: listVisits.map((visit) => visit.id),
      search,
      page,
      pageSize,
      group,
      status,
    });

    const getListOrderItemsByVisitIds = this.orderClient.getListOrderItemsByVisitIds(getListOrderItemsByVisitIdsRequest);

    const getListOrderItemsByVisitIdsResponse = new GetListOrderItemsByVisitIdsResponse(await firstValueFrom(getListOrderItemsByVisitIds));

    const { data: orderItemsGroupByVisitId, total } = getListOrderItemsByVisitIdsResponse;

    const visitIds = isFiltered ? orderItemsGroupByVisitId.map((item) => item.visitId) : listVisits.map((visit) => visit.id);

    if (visitIds.length === 0) {
      return makePaginationResponse([], filter.page, filter.pageSize, 0);
    }

    const result = await this.visitRepository.getVisitSummary(visitIds);

    let resultWithProductInfo;

    resultWithProductInfo = result.map((one) => ({
      ...one,
      prescriptionItems: orderItemsGroupByVisitId.find((item) => item.visitId === one.id)?.items ?? [],
    }));

    if (!group) {
      const medicalResults = await this.getMedicalResults(platformId, resultWithProductInfo.map((visit) => visit.id));

      resultWithProductInfo = resultWithProductInfo.map((visit) => ({
        ...visit,
        diagnosis: this.getFieldValues(medicalResults, visit.id, FORMS.DOCTOR_FORM, FIELDS.DIAGNOSIS) ?? [],
        mainSymptom: this.getFieldValues(medicalResults, visit.id, FORMS.DOCTOR_FORM, FIELDS.MAIN_SYMPTOM) ?? [],
        appointmentDate: this.getFieldValues(medicalResults, visit.id, FORMS.APPOINTMENT_INFO, FIELDS.RE_EXAMINATION_DATE) ?? null,
        progress: this.getFieldValues(medicalResults, visit.id, FORMS.DOCTOR_FORM, FIELDS.PROGRESS) ?? [],
        stage: this.getFieldValues(medicalResults, visit.id, FORMS.DOCTOR_FORM, FIELDS.STAGE) ?? null,
        otherInfo: this.getFieldValues(medicalResults, visit.id, FORMS.DOCTOR_FORM, FIELDS.OTHER_INFO) ?? null,
      }));
    }

    const count = isFiltered ? total : await this.visitRepository.countVisitHistories(platformId, customerId);
    return makePaginationResponse(resultWithProductInfo, filter.page, filter.pageSize, count);
  }

  private async getMedicalResults(platformId: number, visitIds: number[]) {
    const getFormResponseByReferenceCodesRequest = new GetListFormResponsesByReferenceCodesRequest({
      platformId,
      referenceCodes: visitIds?.map((visitId) => visitId.toString()),
      formType: FormType.MEDICAL_RECORD,
    });

    const getFormResponseByReferenceCodes = this.formClient.getListFormResponsesByReferenceCodes(getFormResponseByReferenceCodesRequest);

    const getFormResponseByReferenceCodesResponse = new GetListFormResponsesByReferenceCodesResponse(await firstValueFrom(getFormResponseByReferenceCodes));

    const { formResponses } = getFormResponseByReferenceCodesResponse;

    return formResponses;
  }

  private getFieldValues(formResponses: GetListFormResponsesByReferenceCodesResponse_FormResponse[], visitId: number, formName: string, fieldLabel: string) {
    const fieldResponse = formResponses.find((item) => item.referenceCode === visitId.toString() && item.form.name === formName)
      ?.fieldResponses.find((field) => field.field.label === fieldLabel)?.metadata;

    if (!isJsonString(fieldResponse)) {
      return '';
    }

    return JSON.parse(fieldResponse)?.value;
  }

  async createTestImage(platformId: number, visitId: number, data: CreateTestImageParams) {
    const result = await this.testImageRepository.createImages(platformId, visitId, data);
    return result;
  }

  async deleteTestImageById(platformId: number, id: number) {
    const result = await this.testImageRepository.deleteImageById(platformId, id);
    return result;
  }

  async updateTestComment(platformId: number, visitId: number, data: UpdateTestCommentParam) {
    const existingVisit = await this.visitRepository.getOne(platformId, visitId);

    if (!existingVisit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    return this.visitRepository.updateTestComment(platformId, visitId, data.comment ?? null);
  }

  async updateCheckupFormFileUrl(platformId: number, id: number, url: string) {
    return this.visitRepository.updateCheckupFormFileUrl(platformId, id, url);
  }

  async updateIsInformationFormFilledByPharmacist(platformId: number, visitId: number, isInformationFormFilledByPharmacist: boolean) {
    return this.visitRepository.updateIsInformationFormFilledByPharmacist(platformId, visitId, isInformationFormFilledByPharmacist);
  }

  async createComplaintForQueueLongWait(platformId: number, customerId: number, branchId: number, visitId: number) {
    const complaintBody = new CreateComplaintForLongWaitRequest(
      {
        platformId,
        customerId,
        branchId,
        titleName: 'Phòng khám',
        groupTopicName: 'Thời gian chờ',
        topicName: 'Chờ lâu trong 1 hàng chờ',
        issue: 'Chờ lâu trong 1 hàng chờ',
        visitId,
      },
    );

    const complaint = this.complaintClient.createComplaintForLongWait(complaintBody);

    const { createdComplaintId } = new CreateComplaintForLongWaitResponse(await firstValueFrom(complaint));

    return createdComplaintId;
  }

  async createComplaintForClinicLongWait(platformId: number, customerId: number, branchId: number, visitId: number) {
    const complaintBody = new CreateComplaintForLongWaitRequest(
      {
        platformId,
        customerId,
        branchId,
        titleName: 'Phòng khám',
        groupTopicName: 'Thời gian chờ',
        topicName: 'Chờ lâu xuyên suốt phòng khám',
        issue: 'Chờ lâu xuyên suốt phòng khám',
        visitId,
      },
    );

    const complaint = this.complaintClient.createComplaintForLongWait(complaintBody);

    const { createdComplaintId } = new CreateComplaintForLongWaitResponse(await firstValueFrom(complaint));

    return createdComplaintId;
  }

  async createComplaint(platformId: number, data: CreateVisitComplaintDto) {
    let complaintId: number;
    if (data.visitMovementId) {
      const visitMovement = await this.visitMovementRepository.getOne(platformId, data.visitMovementId);
      if (!visitMovement) {
        throw new BaseException(Errors.CLINIC.VISIT_MOVEMENT_NOT_FOUND);
      }
      const lockKey = this.buildComplaintLockKey(
        platformId,
        visitMovement.visit?.id ?? visitMovement.visitId,
        visitMovement?.queue?.branchId ?? null,
      );
      const locked = await this.tryAcquireComplaintLock(lockKey);
      if (!locked) {
        throw new BaseException(Errors.CLINIC.COMPLAINT_CREATING);
      }
      try {
        const complaint = await this.complaintRepository.findOneByVisitMovementId(platformId, data.visitMovementId);
        if (complaint) {
          throw new BaseException(Errors.CLINIC.COMPLAINT_ALREADY_EXISTS);
        }
        complaintId = await this.createComplaintForQueueLongWait(platformId, visitMovement.visit?.customerId, visitMovement?.queue?.branchId, visitMovement.visit?.id);

        if (complaintId && complaintId !== 0) {
          await this.complaintRepository.createComplaint({
            platformId,
            visitMovementId: data.visitMovementId,
            complaintId,
            branchId: visitMovement?.queue?.branchId,
          });
        }
      } finally {
        await this.releaseComplaintLock(lockKey);
      }
    } else if (data.visitId) {
      const visit = await this.visitRepository.getOne(platformId, data.visitId);
      if (!visit) {
        throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
      }
      const visitMovement = await this.visitMovementRepository.getOneByVisitId(platformId, visit.id);
      if (!visitMovement) {
        throw new BaseException(Errors.CLINIC.VISIT_MOVEMENT_NOT_FOUND);
      }
      const lockKey = this.buildComplaintLockKey(platformId, visit.id, visitMovement?.queue?.branchId ?? null);
      const locked = await this.tryAcquireComplaintLock(lockKey);
      if (!locked) {
        throw new BaseException(Errors.CLINIC.COMPLAINT_CREATING);
      }
      try {
        const complaint = await this.complaintRepository.findOneByVisitIdAndBranchId(platformId, data.visitId, visitMovement?.queue?.branchId);
        if (complaint) {
          throw new BaseException(Errors.CLINIC.COMPLAINT_ALREADY_EXISTS);
        }
        complaintId = await this.createComplaintForClinicLongWait(platformId, visit.customerId, visitMovement?.queue?.branchId, visit.id);
        if (complaintId && complaintId !== 0) {
          await this.complaintRepository.createComplaint({
            platformId,
            visitId: data.visitId,
            complaintId,
            branchId: visitMovement?.queue?.branchId,
          });
        }
      } finally {
        await this.releaseComplaintLock(lockKey);
      }
    }

    return complaintId;
  }

  async findCheckupCountByCustomerIds(platformId: number, customerIds: number[]) {
    const result = await this.visitRepository.findCheckupCountByCustomerIds(platformId, customerIds);

    const data = result.map((one) => ({
      customerId: one.customerId,
      count: one._count.id,
    }));

    return data;
  }
}
