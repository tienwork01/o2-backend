import { CALL_TASK_STATUS, CALL_TYPE_MAPPING, Errors } from '@n-constants';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import {
  FindStaffByIdRequest, FindStaffByIdResponse, FindStaffByTitleIdsRequest, FindStaffByTitleIdsResponse,
} from '@n-protos/gen/src/protos/auth-services_pb';
import { FindMostRecentCheckupByCustomerIdRequest, FindMostRecentCheckupByCustomerIdResponse } from '@n-protos/gen/src/protos/clinic-services_pb';
import {
  FindCustomerByIdRequest,
  FindCustomerByIdResponse,
  FindCustomerByPhoneRequest, FindCustomerByPhoneResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { makePaginationResponse } from '@n-utils';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  CallStatus, CallTaskStatus, CallTaskType, CategoryType, CreatorType,
} from '@prisma/client';
import { Cache } from 'cache-manager';
import { firstValueFrom } from 'rxjs';
import { EXPORT_CALL_TASK_MAPPING } from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import moment from 'moment-timezone';
import { mapKeys } from '@n-utils/map-key.util';
import { AssignedTitleRepository } from '../assigned-titles/assigned-title.repository';
import { CallLogRepository } from '../call-logs/call-log.repository';
import { CallResultRepository } from '../call-results/call-result.repository';
import { CaresoftService } from '../caresoft/caresoft.service';
import { CategoryRepository } from '../categories/category.repository';
import { ForceUpdateLogRepository } from '../force-update-logs/force-update-log.repository';
import { CallTaskRepository } from './call-task.repository';
import {
  CreateCallTaskParams, ImportCallTaskParams, ImportCallTaskResponse, type ImportPicParams,
} from './dto/create-call-task.dto';
import { FilterCallTaskParams } from './dto/filter-call-task.dto';
import { UpdateCallTaskParams } from './dto/update-call-task.dto';

@Injectable()
export class CallTaskService implements OnModuleInit {
  private customerClient;

  private clinicClient;

  private authClient;

  constructor(
    private readonly callTaskRepository: CallTaskRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly assignedTitleRepository: AssignedTitleRepository,
    private readonly callResultRepository: CallResultRepository,
    private readonly callLogRepository: CallLogRepository,
    private readonly caresoftService: CaresoftService,
    private readonly forceUpdateLogRepository: ForceUpdateLogRepository,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
    this.authClient = this.authGrpc.getService('AuthServices');
  }

  async create(data: CreateCallTaskParams) {
    if (data.customerPhone.includes('*') && data.customerId) {
      const findCustomerByIdBody = new FindCustomerByIdRequest({
        platformId: data.platformId,
        customerId: data.customerId,
      });

      const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

      const customer = new FindCustomerByIdResponse(
        await firstValueFrom(findCustomerById),
      );

      if (!customer) {
        throw new BaseException(Errors.CALL.CUSTOMER_NOT_FOUND);
      } else {
        data.customerName = customer.name;
        data.customerPhone = customer.phone;
      }
    } else if (!data.customerPhone.includes('*')) {
      const findCustomerByPhoneBody = new FindCustomerByPhoneRequest({
        platformId: data.platformId,
        customerPhone: data.customerPhone,
      });

      const findCustomerByPhone = this.customerClient.findCustomerByPhone(findCustomerByPhoneBody);

      const customer = new FindCustomerByPhoneResponse(
        await firstValueFrom(findCustomerByPhone),
      );

      if (!customer) {
        throw new BaseException(Errors.CALL.CUSTOMER_NOT_FOUND);
      } else {
        data.customerName = customer.name;
        data.customerId = customer.id;
      }
    }

    if (data.branchId) {
      const branch = await this.categoryRepository.checkCategoriesExistence([data.branchId], data.platformId, CategoryType.branch);
      if (!branch) {
        throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
      }
    }

    return this.callTaskRepository.create(data);
  }

  async importCallTask(user: GetUserDto, data: ImportCallTaskParams[]): Promise<{ successData: ImportCallTaskResponse[], errorData: ImportCallTaskResponse[] }> {
    const { platformId, id: creatorId, name: creatorName } = user;

    const processItem = async (item: ImportCallTaskParams): Promise<ImportCallTaskResponse> => {
      try {
        const { customerPhone } = item;
        if (!customerPhone) {
          throw new BaseException(Errors.CALL.INVALID_CUSTOMER_PHONE);
        }

        const callTask = await this.create({
          ...item,
          deadline: new Date(item.deadline),
          platformId,
          creatorId,
          creatorName,
          creatorType: CreatorType.STAFF,
        });

        return callTask;
      } catch (error) {
        return {
          ...item,
          errorMessage: error?.response?.message,
        };
      }
    };

    const results = await Promise.all(data.map(processItem));
    const successData = results.filter((result): result is ImportCallTaskResponse => !('errorMessage' in result));
    const errorData = results.filter((result): result is ImportCallTaskResponse & { errorMessage: string } => 'errorMessage' in result);

    return { successData, errorData };
  }

  async importPic(platformId: number, data: ImportPicParams[]): Promise<{ successData: ImportCallTaskResponse[], errorData: ImportCallTaskResponse[] }> {
    const staffIds = data
      .filter((item) => item.picId)
      .map((item) => item.picId);

    const staffMap = await this.getStaffMap(platformId, staffIds);
    const callTaskMap = await this.getCallTaskMap(platformId, data);

    const processItem = async (item: ImportPicParams): Promise<ImportCallTaskResponse> => {
      try {
        const { callId, picId, picName } = item;

        if (!callId || !callTaskMap.has(callId)) {
          throw new BaseException(Errors.CALL.CALL_NOT_FOUND);
        }

        const pic = staffMap.get(picId);
        if (!pic) {
          throw new BaseException(Errors.CALL.PIC_NOT_FOUND);
        }

        const updatedCallTask = await this.update(platformId, callId, {
          picId: pic.staffId,
          picName: pic.staffName ?? picName,
        });

        return {
          ...updatedCallTask,
          callLog: updatedCallTask.callLogs?.[0],
        };
      } catch (error) {
        return {
          ...item,
          errorMessage: error?.response?.message,
        };
      }
    };

    const results = await Promise.all(data.map(processItem));
    const successData = results.filter((result): result is ImportCallTaskResponse => !('errorMessage' in result));
    const errorData = results.filter((result): result is ImportCallTaskResponse & { errorMessage: string } => 'errorMessage' in result);

    return { successData, errorData };
  }

  private async getStaffMap(platformId: number, staffIds: number[]): Promise<Map<number, any>> {
    const findStaffByIdRequest = new FindStaffByIdRequest({ platformId, staffIds });
    const findStaffById = this.authClient.findStaffById(findStaffByIdRequest);
    const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
    return new Map(result.staffs.map((staff) => [staff.staffId, staff]));
  }

  private async getCallTaskMap(platformId: number, data: ImportPicParams[]): Promise<Map<number, any>> {
    const callIds = data.map((item) => item.callId).filter(Boolean);
    const callTasks = await this.callTaskRepository.findByIds(platformId, callIds);
    return new Map(callTasks.map((task) => [task.id, task]));
  }

  async findAll(platformId: number, filter: FilterCallTaskParams) {
    const { page, pageSize } = filter;

    if (!filter.start || !filter.end) {
      filter.start = new Date();
      filter.end = new Date();
    }

    const data = await this.callTaskRepository.findAll(
      platformId,
      filter,
    );

    const { status } = filter;
    delete filter.status;

    const [
      { count },
      { count: success },
      { count: failed },
      // { count: pending },
    ] = await Promise.all([
      this.callTaskRepository.count(platformId, filter),
      this.callTaskRepository.count(platformId, { ...filter, status: CallStatus.SUCCESS }),
      this.callTaskRepository.count(platformId, { ...filter, status: CallStatus.FAILED }),
      // this.callTaskRepository.count(platformId, { ...filter, status: CallStatus.PENDING }),
    ]);

    const pending = Number(count) - (Number(success) + Number(failed));

    let requestCount = 0;

    if (status === CallStatus.PENDING) {
      requestCount = pending;
    } else if (status === CallStatus.SUCCESS) {
      requestCount = Number(success);
    } else if (status === CallStatus.FAILED) {
      requestCount = Number(failed);
    } else {
      requestCount = Number(count);
    }

    const result = makePaginationResponse(data, page, pageSize, Number(requestCount));

    return {
      ...result,
      overview: {
        all: count,
        success,
        failed,
        pending,
      },
    };
  }

  async export(platformId: number, filter: FilterCallTaskParams, limit: number, offset: number) {
    const result = await this.callTaskRepository.export(
      platformId,
      filter,
      limit,
      offset,
    );

    return result.map((data) => mapKeys({
      id: data.id,
      customerId: data.customerId,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      type: CALL_TYPE_MAPPING?.[data.type] ?? '',
      branchName: data.branchName,
      resultName: data?.callLog?.resultName,
      status: CALL_TASK_STATUS?.[data.status] ?? '',
      callRecord: data?.callLog?.record,
      callNote: data?.callLog?.note,
      picName: data.picId && data.picName ? `${data.picId} - ${data.picName}` : null,
      callerName: data.callLog?.callerId && data.callLog?.callerName ? `${data.callLog.callerId} - ${data.callLog.callerName}` : '',
      deadline: data.deadline ? moment(data.deadline, TIMEZONE_VN).format('DD/MM/YYYY') : null,
      createdAt: data?.callLog?.createdAt ? moment(data?.callLog?.createdAt, TIMEZONE_VN).format('HH:mm DD/MM/YYYY') : null,
    }, EXPORT_CALL_TASK_MAPPING));
  }

  async findOne(platformId: number, id: number) {
    const callTask = await this.callTaskRepository.findOne(platformId, id, {
      callLogs: {
        include: { result: true },
        orderBy: {
          createdAt: 'asc',
        },
      },
      branch: {
        select: {
          id: true,
          name: true,
          color: true,
        },
      },
    });

    let visit;
    let customerGroup;

    if (callTask.customerId) {
      const findMostRecentCheckupBody = new FindMostRecentCheckupByCustomerIdRequest({
        platformId,
        customerId: callTask.customerId,
      });

      const findMostRecentCheckup = this.clinicClient.findMostRecentCheckupByCustomerId(findMostRecentCheckupBody);

      const { result } = new FindMostRecentCheckupByCustomerIdResponse(
        await firstValueFrom(findMostRecentCheckup),
      );

      visit = result;

      const findCustomerByIdBody = new FindCustomerByIdRequest({
        platformId,
        customerId: callTask.customerId,
      });

      const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);
      const customer = new FindCustomerByIdResponse(await firstValueFrom(findCustomerById));
      customerGroup = customer.group;
    }

    return {
      ...callTask,
      visit,
      customerGroup,
    };
  }

  async update(platformId: number, id: number, data: UpdateCallTaskParams) {
    if (!data.picId && !data.picName && !data.status) {
      throw new BaseException(Errors.INVALID_INPUT);
    }

    return this.callTaskRepository.update(platformId, id, data);
  }

  async updateCallTask(platformId: number, id: number, data: UpdateCallTaskParams) {
    if (data.branchId) {
      const branch = await this.categoryRepository.getCategoryById(data.branchId, platformId);
      if (!branch) {
        throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
      }
    }

    return this.callTaskRepository.update(platformId, id, data);
  }

  async getForTemplateCallTask(platformId: number) {
    const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);
    const assignedTitles = await this.assignedTitleRepository.findAll(platformId);
    const titleIds = assignedTitles.map((title) => title.titleId);

    let staffs = [];
    if (titleIds.length) {
      const findStaffByTitleIdsRequest = new FindStaffByTitleIdsRequest({
        platformId,
        titleIds,
      });

      const findStaffByTitleIds = this.authClient.findStaffByTitleIds(findStaffByTitleIdsRequest);
      const result = new FindStaffByTitleIdsResponse(await firstValueFrom(findStaffByTitleIds));
      staffs = result.staffs;
    }

    const tasks = [
      {
        customerName: 'Nguyễn Văn A',
        customerPhone: '098****321',
        type: CallTaskType.LATE_1_DAY_HAS_MEDICINE,
        branchId: branches?.[0]?.id,
        branchName: branches?.[0]?.name,
        picId: staffs?.[0]?.staffId ?? null,
        picName: staffs?.[0]?.staffName ?? null,
        deadline: '29/07/2024',
        status: CallTaskStatus.INCOMPLETE,
      },
      {
        customerName: 'Nguyễn Văn B',
        customerPhone: '098****103',
        type: CallTaskType.LATE_2_MONTHS_HAS_MEDICINE,
        branchId: branches?.[2]?.id,
        branchName: branches?.[2]?.name,
        picId: staffs?.[0]?.staffId ?? null,
        picName: staffs?.[0]?.staffName ?? null,
        deadline: '29/07/2024',
        status: CallTaskStatus.INCOMPLETE,
      },
      {
        customerName: 'Nguyễn Văn C',
        customerPhone: '092****190',
        type: CallTaskType.NEW_CUSTOMER_AFTER_1_DAY,
        branchId: branches?.[1]?.id,
        branchName: branches?.[1]?.name,
        picId: staffs?.[0]?.staffId ?? null,
        picName: staffs?.[0]?.staffName ?? null,
        deadline: '29/07/2024',
        status: CallTaskStatus.INCOMPLETE,
      },
    ];

    return {
      tasks,
      branches: branches.map(({ id, name, color }) => ({ id, name, color })),
      callTaskTypes: Object.values(CallTaskType),
      staffs,
    };
  }

  async getForTemplatePic(platformId: number) {
    const assignedTitles = await this.assignedTitleRepository.findAll(platformId);
    const titleIds = assignedTitles.map((title) => title.titleId);

    let staffs = [];
    if (titleIds.length) {
      const findStaffByTitleIdsRequest = new FindStaffByTitleIdsRequest({
        platformId,
        titleIds,
      });

      const findStaffByTitleIds = this.authClient.findStaffByTitleIds(findStaffByTitleIdsRequest);
      const result = new FindStaffByTitleIdsResponse(await firstValueFrom(findStaffByTitleIds));
      staffs = result.staffs;
    }

    const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);
    const results = await this.callResultRepository.findAll(platformId);
    const tasks = [
      {
        id: 1,
        customerName: 'Nguyễn Văn A',
        customerPhone: '098****321',
        type: CallTaskType.LATE_1_DAY_HAS_MEDICINE,
        branchId: branches?.[0]?.id,
        branchName: branches?.[0]?.name,
        result: results?.[0]?.name,
        record: 'https://example.com/path/to/audio.mp3',
        note: 'Khách bận đi di lịch vào 23/7-25/7',
        picId: staffs?.[0]?.staffId ?? null,
        picName: staffs?.[0]?.staffName ?? null,
        lastCaller: 'Hoàng Kim Chi',
        deadline: '29/07/2024',
        createdAt: '29/07/2024',
      },
      {
        customerName: 'Nguyễn Văn B',
        customerPhone: '098****103',
        type: CallTaskType.LATE_2_MONTHS_HAS_MEDICINE,
        branchId: branches?.[0]?.id,
        branchName: branches?.[2]?.name,
        result: results?.[0]?.name,
        record: 'https://example.com/path/to/audio.mp3',
        note: 'Khách bận đi di lịch vào 23/7-25/7',
        picId: staffs?.[0]?.staffId ?? null,
        picName: staffs?.[0]?.staffName ?? null,
        lastCaller: 'Hoàng Kim Chi',
        deadline: '29/07/2024',
        createdAt: '29/07/2024',
      },
      {
        customerName: 'Nguyễn Văn C',
        customerPhone: '092****190',
        type: CallTaskType.NEW_CUSTOMER_AFTER_1_DAY,
        branchId: branches?.[0]?.id,
        branchName: branches?.[1]?.name,
        result: results?.[0]?.name,
        record: 'https://example.com/path/to/audio.mp3',
        note: 'Khách bận đi di lịch vào 23/7-25/7',
        picId: staffs?.[0]?.staffId ?? null,
        picName: staffs?.[0]?.staffName ?? null,
        lastCaller: 'Hoàng Kim Chi',
        deadline: '29/07/2024',
        createdAt: '29/07/2024',
      },
    ];

    return {
      staffs,
      branches: branches.map((branch) => ({ id: branch.id, name: branch.name })),
      results: results.map((r) => (r.name)),
      tasks,
    };
  }

  async forceUpdate(platformId: number) {
    const lastUpdate = await this.forceUpdateLogRepository.findOne();
    const isProcessing = lastUpdate?.isProcessing ?? false;
    if (isProcessing === true) {
      throw new BaseException(Errors.CALL.FORCE_UPDATE_ALREADY);
    }

    const callLogs = await this.callLogRepository.findMany({
      where: {
        platformId,
        referenceId: { not: null },
        OR: [
          { record: null },
          { record: { not: { startsWith: 'http' } } },
        ],
      },
    });

    const totalLogs = callLogs.length;
    if (totalLogs) {
      await this.forceUpdateLogRepository.create({
        isProcessing: true,
        totalLogs,
        processedLogs: 0,
        platformId,
      });

      // eslint-disable-next-line no-restricted-syntax
      for (const log of callLogs) {
        await this.caresoftService.addToForceUpdateQueue({
          type: 'force-update-caresoft',
          data: { logId: log.id, platformId, referenceId: log.referenceId },
        });
      }
    }

    return { message: 'Force update triggered' };
  }

  async getStatus() {
    const lastUpdate = await this.forceUpdateLogRepository.findOne();
    const isProcessing = lastUpdate?.isProcessing ?? false;
    const totalLogs = lastUpdate?.totalLogs ?? 0;
    const processedLogs = lastUpdate?.processedLogs ?? 0;
    const updatedAt = lastUpdate?.createdAt;
    const progress = totalLogs ? Math.floor((processedLogs / totalLogs) * 100) : 0;

    return {
      isProcessing,
      totalLogs,
      processedLogs,
      progress,
      updatedAt,
    };
  }

  async findAnonymousPhone(platformId: number, id: number) {
    const callTask = await this.callTaskRepository.findOne(platformId, id);
    if (!callTask) {
      throw new BaseException(Errors.CALL.CALL_NOT_FOUND);
    }

    return callTask.customerPhone;
  }

  async findByCustomerId(platformId: number, customerId: number, filter: PaginationParamsDto) {
    const data = await this.callTaskRepository.findByCustomerId(platformId, customerId, filter);
    const { page, pageSize } = filter;
    const { count } = await this.callTaskRepository.count(platformId, { ...filter, customerId });
    return makePaginationResponse(data, page, pageSize, Number(count));
  }
}
