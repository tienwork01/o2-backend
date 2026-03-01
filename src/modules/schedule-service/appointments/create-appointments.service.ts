import { AppointmentStatusNames, Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  ScheduleServiceAppointment,
  ScheduleServiceShift,
  VisitType,
} from '@prisma/client';
import {
  FindVisitCountByCustomerIdsRequest,
  FindVisitCountByCustomerIdsResponse,
} from '@n-protos/gen/src/protos/clinic-services_pb';
import {
  CreateCustomerUpcomingAppointmentRequest,
  FindCustomerByIdRequest, FindCustomerByIdResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, lastValueFrom } from 'rxjs';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import moment from 'moment-timezone';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';
import { SettingsRepository } from '../settings/settings.repository';
import { StatusRepository } from '../status/status.repository';
import { WorkSchedulesService } from '../work-schedules/work-schedules.service';
import { AppointmentsRepository } from './appointments.repository';
import { CreateAppointmentDto, CreateAppointmentWithSettingDto } from './dto/create-appointment.dto';
import { WorkShiftsService } from '../work-shifts/work-shifts.service';
import { AvailableShiftsForAppointmentsService } from './available-shifts-for-appointments/available-shifts-for-appointments.service';
import { AvailableShiftsForAppointmentsRepository } from './available-shifts-for-appointments/available-shifts-for-appointments.repository';
import { AppointmentsService } from './appointments.service';

@Injectable()
export class CreateAppointmentsService implements OnModuleInit {
  private customerGrpcClient;

  private clinicClient;

  private categoryClient;

  constructor(
    private readonly appointmentsRepository: AppointmentsRepository,
    private readonly settingsRepository: SettingsRepository,
    private readonly scheduleService: WorkSchedulesService,
    private readonly workShiftServices: WorkShiftsService,
    private readonly productServiceSettingsRepository: ProductServiceSettingsRepository,
    private readonly statusRepository: StatusRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly availableShiftsForAppointmentsService: AvailableShiftsForAppointmentsService,
    private readonly availableShiftsForAppointmentsRepository: AvailableShiftsForAppointmentsRepository,
    private readonly appointmentsService: AppointmentsService,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('CATEGORY_GRPC_SERVICE') private readonly categoryGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
    this.categoryClient = this.categoryGrpc.getService('CategoryServices');
  }

  async isAvailableShiftsForSlotSettings(platformId: number, branchId: number, date: Date, productServiceId: number, shiftIds: number[]): Promise<boolean> {
    const listAvailableShifts = await this.workShiftServices.getAvailabilityWorkShiftsForSchedule(
      platformId,
      {
        branchId,
        productServiceId,
        date,
        staffIds: [],
      },
    );

    const findAvailableShifts = listAvailableShifts.filter((item) => shiftIds.includes(item.id) && Number(item.currentSlot) < Number(item.maxSlot));

    return findAvailableShifts.length === shiftIds.length;
  }

  async isAvailableShifts(platformId: number, branchId: number, date: Date, productServiceId: number, staffIds: number[], shiftId: number[]): Promise<boolean> {
    const listAvailableShifts = await this.scheduleService.getListOverlapScheduleByStaff(
      platformId,
      {
        branchId,
        date,
        productServiceId,
        staffIds,
      },
    );

    const findAvailableShifts = listAvailableShifts.filter((item) => shiftId.includes(item.shiftId));

    return findAvailableShifts.length === shiftId.length;
  }

  async create(creatorUser: Omit<GetUserDto, 'titleIds'>, data: CreateAppointmentDto): Promise<ScheduleServiceAppointment> {
    const { participants, ...rest } = data;

    const shift = await this.workShiftServices.getWorkShiftById(creatorUser.platformId, rest.shiftId);

    await this.validateDateAndShift(creatorUser.platformId, rest.branchId, rest.productServiceId, rest.date, shift, participants?.map((p) => p.staffId));

    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(creatorUser.platformId, data.productServiceId);

    const titleIdsByProductService = productServiceSetting.requiredTitleIds;

    const scheduleSettings = await this.settingsRepository.findActiveByTitleIds(creatorUser.platformId, titleIdsByProductService);

    let titleWithMaxShiftsCount = 1;
    if (participants?.length > 1) {
      // Lấy max shiftsCount của các participant tham gia
      const participantTitleIds = participants.map((p) => p.titleId);
      const participantSettings = scheduleSettings.filter((setting) => participantTitleIds.includes(setting.titleId));
      titleWithMaxShiftsCount = participantSettings.reduce((acc, curr) => {
        if (!acc) return curr;
        return acc.shiftsCount > curr.shiftsCount ? acc : curr;
      })?.shiftsCount || 1;
    } else if (participants?.length === 1) {
      // Lấy shiftsCount của chính participant đó
      titleWithMaxShiftsCount = scheduleSettings.find((setting) => setting.titleId === participants[0].titleId)?.shiftsCount || 1;
    }

    const customTitleIdsForAppointments: { titleIds: number[] }[] = [];

    for (let i = 0; i < titleWithMaxShiftsCount; i += 1) {
      let titleIds: number[] = [];
      scheduleSettings.forEach((setting) => {
        if (setting.shiftsCount > i) {
          titleIds = [...titleIds, setting.titleId];
        }
      });

      customTitleIdsForAppointments.push({ titleIds });
    }

    const activeWorkShifts = await this.workShiftServices.getActiveWorkShifts(creatorUser.platformId);

    const subShifts: number[] = [];

    for (let i = 1; i < customTitleIdsForAppointments.length; i += 1) {
      const currentShift = rest.shiftId + i;
      const activeWorkShift = activeWorkShifts.find((one) => one.id === currentShift);
      if (!activeWorkShift) break;

      subShifts.push(activeWorkShift.id);
    }

    // const shiftIds = [rest.shiftId, ...subShifts];

    if (participants?.length > 0) {
      // eslint-disable-next-line no-restricted-syntax
      for (const participant of participants) {
        // const numberOfRequiredShifts = scheduleSettings?.find(
        //   (setting) => setting.titleId === participant.titleId,
        // )?.shiftsCount;

        const listAvailableShiftsWithScheduledStaffs =
          await this.availableShiftsForAppointmentsService.getListAvailableShiftsForAppointments(
            creatorUser.platformId,
            {
              branchId: rest.branchId,
              productServiceId: rest.productServiceId,
              date: rest.date,
              staffIds: [participant.staffId],
            },
          );

        const isAvailableShifts = listAvailableShiftsWithScheduledStaffs.filter(
          (one) => one.isAvailableWithoutSlotSettings && rest.shiftId === one.id,
        );

        if (isAvailableShifts.length === 0) {
          throw new BaseException(Errors.APPOINTMENT.PARTICIPANT_NOT_AVAILABLE);
        }
        // // Nếu muốn yêu cầu chính xác số ca trực theo quy định
        // if (isAvailableShifts?.length < numberOfRequiredShifts) {
        //   throw new BaseException(Errors.APPOINTMENT.PARTICIPANT_NOT_AVAILABLE);
        // }

        // // Hoặc nếu muốn kiểm tra xem participant có khả dụng cho tất cả các ca đã chọn không
        // if (isAvailableShifts?.length < shiftIds.length) {
        //   throw new BaseException(Errors.APPOINTMENT.PARTICIPANT_NOT_AVAILABLE);
        // }
      }
    }

    let customerPhone;
    try {
      const findCustomerByIdRequest = new FindCustomerByIdRequest({
        platformId: creatorUser.platformId,
        customerId: data.customerId,
      });

      const findCustomerById = this.customerGrpcClient.findCustomerById(findCustomerByIdRequest);

      const findCustomerByIdResponse = new FindCustomerByIdResponse(await lastValueFrom(findCustomerById));
      customerPhone = findCustomerByIdResponse.phone;
    } catch (error) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_NOT_FOUND);
    }

    const canceledStatus = await this.statusRepository.findByName(creatorUser.platformId, AppointmentStatusNames.CANCELED);

    // Get visit count from clinic service
    let visitCount = null;
    try {
      const findVisitCountRequest = new FindVisitCountByCustomerIdsRequest({
        platformId: creatorUser.platformId,
        customerIds: [data.customerId],
      });

      const response = await firstValueFrom(
        this.clinicClient.findVisitCountByCustomerIds(findVisitCountRequest),
      );

      const { result } = new FindVisitCountByCustomerIdsResponse(response);
      visitCount = result[0]?.count || 0;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error getting visit count:', error);
    }

    const visitType = await this.appointmentsService.checkVisitType(
      creatorUser.platformId,
      data.customerId,
      data.productServiceId,
      data.date,
    );

    return this.txHost.withTransaction(async () => {
      await this.appointmentsRepository
        .updateStatusAppointmentsByCustomerId(creatorUser.platformId, data.customerId, canceledStatus.id);

      const firstAppointment = await this.createAppointment(
        creatorUser,
        {
          ...rest,
          participants,
          parentId: null,
          customerPhone,
        },
        visitCount,
        visitType,
      );

      const createCustomerUpcomingAppointmentRequest = new CreateCustomerUpcomingAppointmentRequest({
        platformId: creatorUser.platformId,
        body: {
          customerId: data.customerId,
          date: data.date.toISOString(),
          shiftId: data.shiftId,
          shiftStart: shift.start.toISOString(),
          shiftEnd: shift.end.toISOString(),
        },
      });

      const createCustomerUpcomingAppointment = this.customerGrpcClient.createCustomerUpcomingAppointment(createCustomerUpcomingAppointmentRequest);

      await firstValueFrom(createCustomerUpcomingAppointment);

      const createPromises = customTitleIdsForAppointments.map((customTitleIdsForAppointment, index) => {
        if (index === 0) return firstAppointment;
        if (subShifts.includes(rest.shiftId + index)) {
          const createAppointment = this.createAppointment(
            creatorUser,
            {
              ...rest,
              customerPhone,
              shiftId: rest.shiftId + index,
              participants: participants?.filter((p) => customTitleIdsForAppointment.titleIds.includes(p.titleId)),
              parentId: firstAppointment.id,
            },
            visitCount,
            visitType,
          );

          return createAppointment;
        }

        return null;
      });

      await Promise.all(createPromises);

      return firstAppointment;
    });
  }

  async createAppointment(creatorUser: Omit<GetUserDto, 'titleIds'>, data: CreateAppointmentWithSettingDto, visitCount: number, visitType: VisitType): Promise<ScheduleServiceAppointment> {
    const {
      id: creatorId, name: creatorName, phone: creatorPhone, avatarUrl: creatorAvatarUrl, platformId,
    } = creatorUser;

    const {
      customerId,
      customerPhone,
      customerName,
      customerAvatarUrl,
      branchId,
      productServiceId,
      date,
      shiftId,
      statusId,
      participants,
      parentId,
      note,
    } = data;

    const createdAppointment = await this.appointmentsRepository.create({
      platformId,
      customerId,
      customerPhone,
      customerName,
      customerAvatarUrl,
      date,
      shiftId,
      statusId,
      branchId,
      productServiceId,
      creatorId,
      creatorName,
      creatorPhone,
      creatorAvatarUrl,
      parentId,
      note,
      visitCount,
      visitType,
    }, participants);

    return createdAppointment;
  }

  async validateDateAndShift(platformId: number, branchId: number, productServiceId: number, date: Date, shift: ScheduleServiceShift, participantIds: number[]) {
    const dayFromSunday = moment(date).tz(TIMEZONE_VN).day();

    const isDateBeforeCurrentDate = moment(date).tz(TIMEZONE_VN).startOf('day').isBefore(moment().tz(TIMEZONE_VN).startOf('day'));

    const isShiftAfterCurrentTimeAtLeast30Min = this.availableShiftsForAppointmentsService.checkShiftAfterCurrentDateTimeAtLeast30Min(shift);

    const isDateToday = moment(date).tz(TIMEZONE_VN).startOf('day').isSame(moment().tz(TIMEZONE_VN).startOf('day'));

    if (participantIds.length > 0) {
      const hasNurse = await this.availableShiftsForAppointmentsService.checkNurseByStaffIds(platformId, participantIds);

      const isValidTimeRegardingNurse = await this.availableShiftsForAppointmentsService.checkValidTimeRegardingNurse(platformId, hasNurse, dayFromSunday, branchId);

      const isValidTime = (!isDateBeforeCurrentDate && !isDateToday) || (isDateToday && isShiftAfterCurrentTimeAtLeast30Min && isValidTimeRegardingNurse);

      if (!isValidTime) {
        throw new BaseException(Errors.APPOINTMENT.INVALID_DATETIME);
      }
    } else {
      const isValidTimeAfterNow = !(isDateBeforeCurrentDate || (isDateToday && !isShiftAfterCurrentTimeAtLeast30Min));

      if (!isValidTimeAfterNow) {
        throw new BaseException(Errors.APPOINTMENT.INVALID_DATETIME);
      }
    }
  }
}
