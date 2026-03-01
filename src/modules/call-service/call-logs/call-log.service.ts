import { Errors } from '@n-constants';
import { EXPORT_CALL_LOG_INCOMING_MAPPING, EXPORT_CALL_LOG_OUTGOING_MAPPING } from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { FindCustomerByIdRequest, FindCustomerByIdResponse, FindCustomerByPhoneRequest, FindCustomerByPhoneResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { makePaginationResponse, maskString } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  CallStatus, CallType, Prisma,
} from '@prisma/client';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { mapKeys } from '../../../utils/map-key.util';
import { CallNoteRepository } from '../call-notes/call-notes.repository';
import { CallResultRepository } from '../call-results/call-result.repository';
import { CallTaskRepository } from '../call-tasks/call-task.repository';
import { CaresoftService } from '../caresoft/caresoft.service';
import { CategoryRepository } from '../categories/category.repository';
import { CallLogRepository } from './call-log.repository';
import { CreateCallLogParams } from './dto/create-call-log.dto';
import { FilterCallLogParams } from './dto/filter-call-log.dto';
import { FilterUserParams } from './dto/filter-user.dto';
import { UpdateCallLogParams } from './dto/update-call-log.dto';

@Injectable()
export class CallLogService implements OnModuleInit {
  private customerClient;

  constructor(
    private readonly callLogRepository: CallLogRepository,
    private readonly callTaskRepository: CallTaskRepository,
    private readonly callResultRepository: CallResultRepository,
    private readonly caresoftService: CaresoftService,
    private readonly categoryRepository: CategoryRepository,
    private readonly callNoteRepository: CallNoteRepository,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  onModuleInit() {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
  }

  async findUser(platformId: number, filter: FilterUserParams) {
    const { page, pageSize } = filter;
    const data = await this.callLogRepository.findUser(
      platformId,
      filter,
    );

    const count = await this.callLogRepository.countUser(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async findAll(platformId: number, filter: FilterCallLogParams) {
    const { page, pageSize } = filter;

    // if (!filter.start || !filter.end) {
    //   filter.start = new Date();
    //   filter.end = new Date();
    // }

    const data = await this.callLogRepository.findAll(
      platformId,
      filter,
    );

    const { status } = filter;

    delete filter.status;
    const [all, failed, pending] = await Promise.all([
      this.callLogRepository.count(platformId, filter),
      this.callLogRepository.count(platformId, { ...filter, status: CallStatus.FAILED }),
      this.callLogRepository.count(platformId, { ...filter, status: CallStatus.PENDING }),
    ]);

    let requestCount = 0;
    if (status === CallStatus.PENDING) {
      requestCount = Number(pending);
    } else if (status === CallStatus.SUCCESS) {
      requestCount = Number(all) - Number(failed) - Number(pending);
    } else if (status === CallStatus.FAILED) {
      requestCount = Number(failed);
    } else {
      requestCount = Number(all);
    }

    const result = makePaginationResponse(data, page, pageSize, Number(requestCount));
    return {
      ...result,
      data: result.data.map((callLog) => {
        if (callLog.type === CallType.OUTGOING) {
          return {
            ...callLog,
            receiverPhone: maskString('*', 3, callLog.receiverPhone, 3),
          };
        }
        return {
          ...callLog,
          callerPhone: maskString('*', 3, callLog.callerPhone, 3),
        };
      }),
      overview: {
        all: Number(all),
        success: Number(all) - Number(failed) - Number(pending),
        failed: Number(failed),
        pending: Number(pending),
      },
    };
  }

  async export(platformId: number, filter: FilterCallLogParams, limit: number, offset: number) {
    const data = await this.callLogRepository.export(
      platformId,
      filter,
      limit,
      offset,
    );

    return data.map((callLog) => {
      if (callLog.type === CallType.OUTGOING) {
        return mapKeys({
          receiverId: callLog.receiverId ?? '-',
          receiverName: callLog.receiverName,
          record: callLog.record ?? '-',
          callerPhone: callLog.callerId && callLog.callerName ? `${callLog.callerId} - ${callLog.callerName}` : '-',
          deadline: callLog?.deadline ? moment.tz(callLog.deadline, TIMEZONE_VN).format('HH:mm DD/MM/YYYY') : '-',
          result: callLog?.result?.name ?? '-',
          createdAt: moment.tz(callLog.createdAt, TIMEZONE_VN).format('HH:mm DD/MM/YYYY'),
        }, EXPORT_CALL_LOG_OUTGOING_MAPPING);
      }
      return mapKeys({
        callerId: callLog.callerId ?? '-',
        callerName: callLog.callerName,
        record: callLog.record ?? '-',
        receiverPhone: callLog.receiverId && callLog.receiverName ? `${callLog.receiverId} - ${callLog.receiverName}` : '-',
        deadline: callLog?.deadline ? moment.tz(callLog.deadline, TIMEZONE_VN).format('HH:mm DD/MM/YYYY') : '-',
        result: callLog?.result?.name ?? '-',
        createdAt: moment.tz(callLog.createdAt, TIMEZONE_VN).format('HH:mm DD/MM/YYYY'),
      }, EXPORT_CALL_LOG_INCOMING_MAPPING);
    });
  }

  async create(user: GetUserDto, data: CreateCallLogParams) {
    const agentId = data.ipPhone;

    // Login to Caresoft
    await this.caresoftService.login(agentId);

    let newCallLogData;
    switch (data.type) {
      case CallType.OUTGOING:
        // Get customer by receiverPhone
        if (data.receiverPhone.includes('*')) {
          const task = await this.callTaskRepository.findOne(user.platformId, data.taskId);
          if (!task) {
            throw new BaseException(Errors.CALL.CALL_TASK_NOT_FOUND);
          }
          data.deadline = task.deadline;

          if (!data.receiverId) {
            data.receiverPhone = task.customerPhone;
            data.receiverName = task.customerName ?? null;
            data.receiverId = task.customerId ?? null;
          } else {
            const findCustomerByIdBody = new FindCustomerByIdRequest(
              {
                platformId: user.platformId,
                customerId: data.receiverId,
              },
            );

            const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

            const customer = new FindCustomerByIdResponse(
              await firstValueFrom(findCustomerById),
            );

            if (!customer) {
              throw new BaseException(Errors.CALL.CUSTOMER_NOT_FOUND);
            } else {
              data.receiverName = customer.name;
              data.receiverPhone = customer.phone;
            }
          }
        }

        newCallLogData = {
          platformId: user.platformId,
          ...data,
          callerId: user.id,
          callerName: user.name,
          callerPhone: user.phone,
          creatorId: user.id,
          creatorName: user.name,
        };
        break;

      case CallType.INCOMING:
        if (!data.callerPhone.includes('*')) {
          const findCustomerByPhoneBody = new FindCustomerByPhoneRequest(
            {
              platformId: user.platformId,
              customerPhone: data.callerPhone,
            },
          );

          const findCustomerByPhone = this.customerClient.findCustomerByPhone(findCustomerByPhoneBody);

          const customer = new FindCustomerByPhoneResponse(
            await firstValueFrom(findCustomerByPhone),
          );

          if (customer) {
            data.callerId = customer.id;
            data.callerName = customer.name;
          }
        } else if (data.callerId > 0) {
          const findCustomerByIdBody = new FindCustomerByIdRequest(
            {
              platformId: user.platformId,
              customerId: data.callerId,
            },
          );

          const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

          const customer = new FindCustomerByIdResponse(
            await firstValueFrom(findCustomerById),
          );

          if (customer) {
            data.callerName = customer.name;
            data.callerPhone = customer.phone;
          }
        }

        newCallLogData = {
          platformId: user.platformId,
          ...data,
          receiverId: user.id,
          receiverName: user.name,
          receiverPhone: user.phone,
          creatorId: user.id,
          creatorName: user.name,
          callerPhone: data.callerPhone,
          callerName: data.callerName,
          callerId: data.callerId,
        };

        break;
      default:
        throw new BaseException(Errors.DEFAULT);
    }

    const callLog = await this.callLogRepository.create(newCallLogData);

    const link = await this.caresoftService.getLinkCallByPhone(agentId, data.receiverPhone);

    let branch = null;
    if (callLog.task?.id && callLog.task?.branchId) branch = await this.categoryRepository.findById(user.platformId, callLog.task.branchId);

    return {
      link,
      data: {
        ...callLog,
        task: callLog.task && {
          ...callLog.task,
          branchName: branch?.name,
        },
      },
    };
  }

  async update(user: GetUserDto, id: number, data: UpdateCallLogParams) {
    const { platformId, id: creatorId, name: creatorName } = user;
    const { referenceId, deadline, ...rest } = data;

    const updateData: Prisma.CallServiceCallLogUncheckedUpdateInput = {};

    if (referenceId) {
      updateData.referenceId = referenceId;
      await this.caresoftService.addToUpdateRecordQueue({
        type: 'update-record-caresoft',
        data: { logId: id, platformId, referenceId },
      });
    }

    if (JSON.stringify(rest) !== '{}') {
      if (rest.resultId) {
        const callResult = await this.callResultRepository.findOne(platformId, rest.resultId);
        if (!callResult) {
          throw new BaseException(Errors.CALL.CALL_RESULT_NOT_FOUND);
        }
        updateData.resultId = rest.resultId;
      } else {
        updateData.resultId = null;
      }

      if (rest.status !== undefined) {
        updateData.status = rest.status;
      }

      if (rest.note !== undefined) {
        updateData.note = rest.note;
      } else {
        updateData.note = null;
      }

      // if (rest.callerId) {
      //   updateData.callerId = rest.callerId;
      // }

      // if (rest.callerName) {
      //   updateData.callerName = rest.callerName;
      // }

      // if (rest.callerPhone) {
      //   updateData.callerPhone = rest.callerPhone;
      // }
    }

    const returnedCallLog = await this.txHost.withTransaction(async () => {
      const callLog = await this.callLogRepository.update(platformId, id, updateData);

      const hasNoteUpdate = (updateData.note as string)?.trim();

      if (hasNoteUpdate) {
        const note = await this.callNoteRepository.getNoteByCallLogId(platformId, callLog.id);
        if (!note) {
          await this.callNoteRepository.create({
            platformId,
            callLogId: callLog.id,
            creatorId,
            creatorName,
            customerId: callLog.receiverId,
            customerName: callLog.receiverName,
            customerPhone: callLog.receiverPhone,
            note: updateData.note as string,
            resultId: callLog.resultId,
          });
        } else {
          await this.callNoteRepository.update(platformId, note.id, {
            note: updateData.note as string,
            resultId: callLog.resultId,
          });
        }
      } else {
        await this.callNoteRepository.deleteMany(platformId, callLog.id);
      }

      return callLog;
    });

    if (deadline) {
      await this.callTaskRepository.update(platformId, returnedCallLog.taskId, {
        deadline,
      });
    }

    return returnedCallLog;
  }

  async findById(user: GetUserDto, id: number) {
    const callLog = await this.callLogRepository.findOne(user.platformId, id);
    if (!callLog) {
      throw new BaseException(Errors.CALL.CALL_NOT_FOUND);
    }
    return callLog;
  }
}
