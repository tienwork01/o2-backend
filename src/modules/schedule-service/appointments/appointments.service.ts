import { AppointmentStatusNames, Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { AppointmentStatus, ScheduleServiceAppointment, VisitType } from '@prisma/client';
import moment from 'moment-timezone';
// import { sendSMS } from '@n-utils/sms.util';
import {
  FindMostRecentCheckupByCustomerIdRequest,
  FindMostRecentCheckupByCustomerIdResponse,
  FindVisitCountByCustomerIdsRequest,
  FindVisitCountByCustomerIdsResponse,
  FindCheckupCountByCustomerIdsRequest,
  FindCheckupCountByCustomerIdsResponse,
} from '@n-protos/gen/src/protos/clinic-services_pb';
import {
  FindCustomerByIdRequest, FindCustomerByIdResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, lastValueFrom } from 'rxjs';
import {
  GetProductServiceTitlesRequest,
  GetProductServiceTitlesResponse,
} from '@n-protos/gen/src/protos/category-services_pb';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';
import { SettingsRepository } from '../settings/settings.repository';
import { StatusRepository } from '../status/status.repository';
import { WorkSchedulesService } from '../work-schedules/work-schedules.service';
import { AppointmentsRepository } from './appointments.repository';
import { CheckAppointmentParams } from './dto/check-appointment.dto';
import { CreateAppointmentDto, CreateAppointmentWithSettingDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { WorkShiftsService } from '../work-shifts/work-shifts.service';

@Injectable()
export class AppointmentsService implements OnModuleInit {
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
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('CATEGORY_GRPC_SERVICE') private readonly categoryGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
    this.categoryClient = this.categoryGrpc.getService('CategoryServices');
  }

  private async getVisitCount(platformId: number, customerId: number) {
    try {
      const findCheckupCountRequest = new FindCheckupCountByCustomerIdsRequest({
        platformId,
        customerIds: [customerId],
      });

      const response = await firstValueFrom(
        this.clinicClient.findCheckupCountByCustomerIds(findCheckupCountRequest),
      );

      const { result } = new FindCheckupCountByCustomerIdsResponse(response);
      return result[0]?.count ?? 0;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error getting checkup count:', error);
      return null;
    }
  }

  private async getMostRecentVisitDate(platformId: number, customerId: number) {
    try {
      const request = new FindMostRecentCheckupByCustomerIdRequest({
        platformId,
        customerId,
      });

      const response = await firstValueFrom(
        this.clinicClient.findMostRecentCheckupByCustomerId(request),
      );

      const { result } = new FindMostRecentCheckupByCustomerIdResponse(response);
      if (result?.createdAt) {
        return new Date(result.createdAt);
      }
      return null;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error getting latest visit:', error);
      return null;
    }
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

  async checkVisitType(
    platformId: number,
    customerId: number,
    productServiceId: number,
    appointmentDate: Date,
  ): Promise<VisitType> {
    const hasDoctorTitle = await this.hasDoctorTitleByProductService(platformId, productServiceId);

    if (!hasDoctorTitle) return VisitType.REVISIT;

    let visitCount = await this.getVisitCount(platformId, customerId);

    if (visitCount === 0) {
      return VisitType.NEW;
    }

    visitCount = visitCount ?? null;

    if (visitCount && visitCount > 0) {
      const latestVisitDate = await this.getMostRecentVisitDate(platformId, customerId);
      if (latestVisitDate) {
        const daysDiff = moment(appointmentDate).diff(moment(latestVisitDate), 'days');
        if (daysDiff >= 365) return VisitType.RETURN_AFTER_YEAR;
      }
    }

    return VisitType.REVISIT;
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

  async createV2(creatorUser: GetUserDto, data: CreateAppointmentDto): Promise<ScheduleServiceAppointment> {
    const { participants, ...rest } = data;
    // const participantTitles = [...new Set([...participants.map((participant) => participant.titleId)])];
    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(creatorUser.platformId, data.productServiceId);

    // const titleIdsByProductService = productServiceSetting.requiredTitleIds?.filter((titleId) => participantTitles.includes(titleId));
    const titleIdsByProductService = productServiceSetting.requiredTitleIds;

    const scheduleSettings = await this.settingsRepository.findActiveByTitleIds(creatorUser.platformId, titleIdsByProductService);

    const titleWithMaxShiftsCount = scheduleSettings.reduce((acc, curr) => {
      if (!acc) return curr;

      return acc.shiftsCount > curr.shiftsCount ? acc : curr;
    });

    const customTitleIdsForAppointments: { titleIds: number[] }[] = [];

    for (let i = 0; i < titleWithMaxShiftsCount.shiftsCount; i += 1) {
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
      const activeWorkShift = activeWorkShifts.find((shift) => shift.id === currentShift);
      if (!activeWorkShift) break;

      subShifts.push(activeWorkShift.id);
    }

    if (participants?.length > 0) {
      const shiftIds = Array.from({ length: titleWithMaxShiftsCount?.shiftsCount }, (_, index) => data.shiftId + index);

      const countAppointmentsGroupByStaffs = await this.appointmentsRepository.countAppointmentsGroupByStaffs(
        creatorUser.platformId,
        data.branchId,
        data.date,
        shiftIds,
        participants?.map((item) => item.staffId),
      );

      participants.forEach((participant) => {
        const countAppointment = countAppointmentsGroupByStaffs.find((appointment) => appointment.staffId === participant.staffId);
        const maxNumberOfCustomers = scheduleSettings.find((setting) => setting.titleId === participant.titleId)?.maxNumberOfCustomers;
        if (countAppointment) {
          if (countAppointment.customerCount >= maxNumberOfCustomers) {
            throw new BaseException(Errors.APPOINTMENT.PARTICIPANT_MAX_APPOINTMENT_EXCEEDED);
          }
        }
      });
    }

    const isAvailableShift = await this
      .isAvailableShiftsForSlotSettings(
        creatorUser.platformId,
        data.branchId,
        data.date,
        data.productServiceId,
        [rest.shiftId],
      );

    if (!isAvailableShift) {
      throw new BaseException(Errors.APPOINTMENT.PARTICIPANT_NOT_AVAILABLE);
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

    return this.txHost.withTransaction(async () => {
      await this.appointmentsRepository.updateStatusAppointmentsByCustomerId(creatorUser.platformId, data.customerId, canceledStatus.id);

      const firstAppointment = await this.createAppointmentV2(
        creatorUser,
        {
          ...rest,
          participants,
          parentId: null,
          customerPhone,
        },
        visitCount,
      );

      const createPromises = customTitleIdsForAppointments.map((customTitleIdsForAppointment, index) => {
        if (index === 0) return firstAppointment;
        if (subShifts.includes(rest.shiftId + index)) {
          const createAppointment = this.createAppointmentV2(
            creatorUser,
            {
              ...rest,
              customerPhone,
              shiftId: rest.shiftId + index,
              participants: participants?.filter((p) => customTitleIdsForAppointment.titleIds.includes(p.titleId)),
              parentId: firstAppointment.id,
            },
            visitCount,
          );

          return createAppointment;
        }

        return null;
      });

      await Promise.all(createPromises);

      return firstAppointment;
    });
  }

  async create(creatorUser: GetUserDto, data: CreateAppointmentDto): Promise<ScheduleServiceAppointment> {
    const { participants, ...rest } = data;
    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(creatorUser.platformId, data.productServiceId);

    const titleIdsByProductService = productServiceSetting.requiredTitleIds;

    const scheduleSettings = await this.settingsRepository.findActiveByTitleIds(creatorUser.platformId, titleIdsByProductService);

    const titleWithMaxShiftsCount = scheduleSettings.reduce((acc, curr) => {
      if (!acc) return curr;

      return acc.shiftsCount > curr.shiftsCount ? acc : curr;
    });

    const customTitleIdsForAppointments: { titleIds: number[] }[] = [];

    for (let i = 0; i < titleWithMaxShiftsCount.shiftsCount; i += 1) {
      let titleIds: number[] = [];
      scheduleSettings.forEach((setting) => {
        if (setting.shiftsCount > i) {
          titleIds = [...titleIds, setting.titleId];
        }
      });

      customTitleIdsForAppointments.push({ titleIds });
    }

    const isAvailableShift = await this
      .isAvailableShifts(
        creatorUser.platformId,
        data.branchId,
        data.date,
        data.productServiceId,
        participants?.map((item) => item.staffId),
        customTitleIdsForAppointments.map((item, index) => data.shiftId + index),
      );

    if (!isAvailableShift) {
      throw new BaseException(Errors.APPOINTMENT.PARTICIPANT_NOT_AVAILABLE);
    }

    const validateAppointmentsPromises = customTitleIdsForAppointments.map(async (customTitleIdsForAppointment, index) => {
      const isAppointmentExisted = await this.appointmentsRepository.findUnique({
        platformId: creatorUser.platformId,
        customerId: data.customerId,
        date: data.date,
        shiftId: data.shiftId + index,
      });

      // Hotfix for appointment existed
      if (isAppointmentExisted && isAppointmentExisted.statusId !== 3) {
        throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_EXISTED);
      }

      return true;
    });

    await Promise.all(validateAppointmentsPromises);

    // const shift = await this.workShiftRepository.findById(creatorUser.platformId, data.shiftId);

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

    const visitType = await this.checkVisitType(
      creatorUser.platformId,
      data.customerId,
      data.productServiceId,
      data.date,
    );

    const canceledStatus = await this.statusRepository.findByName(creatorUser.platformId, AppointmentStatusNames.CANCELED);

    return this.txHost.withTransaction(async () => {
      await this.appointmentsRepository.updateStatusAppointmentsByCustomerId(creatorUser.platformId, data.customerId, canceledStatus.id);

      const firstAppointment = await this.createAppointment(
        creatorUser,
        {
          ...rest,
          participants,
          parentId: null,
          customerPhone,
        },
        customTitleIdsForAppointments[0].titleIds,
        visitType,
      );

      const createPromises = customTitleIdsForAppointments.map((customTitleIdsForAppointment, index) => {
        if (index === 0) return firstAppointment;
        const createAppointment = this.createAppointment(
          creatorUser,
          {
            ...rest,
            customerPhone,
            shiftId: rest.shiftId + index,
            participants: participants?.filter((p) => customTitleIdsForAppointment.titleIds.includes(p.titleId)),
            parentId: firstAppointment.id,
          },
          customTitleIdsForAppointment.titleIds,
          visitType,
        );

        return createAppointment;
      });

      await Promise.all(createPromises);

      // await sendSMS(
      //   customerPhone,
      //   `Bạn đã đặt lịch thành công vào khung giờ ${moment(shift.start).format('HH:mm')}-${moment(shift.end).format('HH:mm')} ngày ${moment(data.date).format('DD/MM/YYYY')}`,
      // );

      return firstAppointment;
    });
  }

  async createAppointmentV2(creatorUser: GetUserDto, data: CreateAppointmentWithSettingDto, visitCount: number): Promise<ScheduleServiceAppointment> {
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
    }, participants);

    return createdAppointment;
  }

  async createAppointment(
    creatorUser: GetUserDto,
    data: CreateAppointmentWithSettingDto,
    titleIdsByProductService: number[],
    visitType: VisitType,
  ): Promise<ScheduleServiceAppointment> {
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

    // Get visit count from clinic service
    let visitCount = null;
    try {
      const findVisitCountRequest = new FindVisitCountByCustomerIdsRequest({
        platformId,
        customerIds: [customerId],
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

    await this.appointmentsRepository.updateNumberCustomersByStaffIds(
      platformId,
      branchId,
      date,
      shiftId,
      participants.map((item) => item.staffId),
      'increment',
    );

    await this.appointmentsRepository.updateCountAppointmentByTitleIds(
      platformId,
      branchId,
      date,
      shiftId,
      titleIdsByProductService,
      'increment',
    );

    return createdAppointment;
  }

  async updateAppointment(id: number, creatorUser: GetUserDto, data: UpdateAppointmentDto) {
    const {
      platformId,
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
      note,
    } = data;

    const canceledStatus = await this.statusRepository.findByName(platformId, AppointmentStatusNames.CANCELED);

    if (statusId && statusId === canceledStatus.id) {
      const canceledAppointment = await this.cancelAppointment(platformId, id);

      return canceledAppointment;
    }

    const findAppointmentById = await this.appointmentsRepository.findById(platformId, id, true);

    if (!findAppointmentById) {
      throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_NOT_FOUND);
    }

    if (
      branchId !== findAppointmentById.branchId
      || date.toDateString() !== findAppointmentById.date.toDateString()
      || shiftId !== findAppointmentById.shiftId
      || productServiceId !== findAppointmentById.productServiceId
    ) {
      const isAppointmentExisted = await this.appointmentsRepository.findUnique({
        platformId,
        customerId,
        date,
        shiftId,
      });

      // Hotfix for appointment existed
      if (isAppointmentExisted && isAppointmentExisted.statusId !== 3 && isAppointmentExisted.id !== id) {
        throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_EXISTED);
      }
    }

    const isAvailableShift = await this.isAvailableShifts(platformId, branchId, date, productServiceId, participants?.map((item) => item.staffId), [shiftId]);

    if (!isAvailableShift) {
      throw new BaseException(Errors.APPOINTMENT.PARTICIPANT_NOT_AVAILABLE);
    }

    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(platformId, findAppointmentById.productServiceId);

    const titleIdsByProductService = productServiceSetting.requiredTitleIds;

    let newTitleIdsByProductService;
    if (productServiceId !== findAppointmentById.productServiceId) {
      const newProductServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(platformId, productServiceId);
      newTitleIdsByProductService = newProductServiceSetting.requiredTitleIds;
    }

    return this.txHost.withTransaction(async () => {
      const updatedAppointment = await this.appointmentsRepository.update({
        id,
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
        note,
      }, participants);

      if (
        branchId !== findAppointmentById.branchId
        || date !== findAppointmentById.date
        || shiftId !== findAppointmentById.shiftId
        || productServiceId !== findAppointmentById.productServiceId
      ) {
        await this.appointmentsRepository.updateNumberCustomersByStaffIds(
          platformId,
          findAppointmentById.branchId,
          findAppointmentById.date,
          findAppointmentById.shiftId,
          findAppointmentById.participants.map((item) => item.staffId),
          'decrement',
        );

        await this.appointmentsRepository.updateCountAppointmentByTitleIds(
          platformId,
          findAppointmentById.branchId,
          findAppointmentById.date,
          findAppointmentById.shiftId,
          titleIdsByProductService,
          'decrement',
        );

        await this.appointmentsRepository.updateNumberCustomersByStaffIds(
          platformId,
          branchId,
          date,
          shiftId,
          participants.map((item) => item.staffId),
          'increment',
        );

        await this.appointmentsRepository.updateCountAppointmentByTitleIds(
          platformId,
          branchId,
          date,
          shiftId,
          productServiceId === findAppointmentById.productServiceId ? titleIdsByProductService : newTitleIdsByProductService,
          'increment',
        );
      }

      return updatedAppointment;
    });
  }

  async cancelAppointment(platformId: number, id: number) {
    const findAppointmentById = await this.appointmentsRepository.findById(platformId, id, true);

    if (!findAppointmentById) {
      throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_NOT_FOUND);
    }

    const canceledStatus = await this.statusRepository.findByName(platformId, AppointmentStatusNames.CANCELED);

    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(platformId, findAppointmentById.productServiceId);

    const titleIdsByProductService = productServiceSetting.requiredTitleIds;

    return this.txHost.withTransaction(async () => {
      const updatedAppointment = await this.appointmentsRepository.update({
        id,
        statusId: canceledStatus.id,
      }, []);

      await this.appointmentsRepository.updateNumberCustomersByStaffIds(
        platformId,
        findAppointmentById.branchId,
        findAppointmentById.date,
        findAppointmentById.shiftId,
        findAppointmentById.participants.map((item) => item.staffId),
        'decrement',
      );

      await this.appointmentsRepository.updateCountAppointmentByTitleIds(
        platformId,
        findAppointmentById.branchId,
        findAppointmentById.date,
        findAppointmentById.shiftId,
        titleIdsByProductService,
        'decrement',
      );

      return updatedAppointment;
    });
  }

  async getAppointmentById(platformId: number, id: number) {
    const settings = await this.settingsRepository.findAll(platformId);
    const appointmentSettingTitles = settings.map((setting) => setting.titleId);

    return this.appointmentsRepository.findWithAppointmentSettingTitlesById(id, appointmentSettingTitles);
  }

  async checkCustomerAppointment(platformId: number, customerId: number, filter: CheckAppointmentParams) {
    const { datetime } = filter;
    const momentDateTime = moment.parseZone(datetime);
    const currentDate = momentDateTime.format('YYYY-MM-DD');

    const appointments = await this.appointmentsRepository.findByCustomerIdAndBranchIdInTheNext7Days(
      platformId,
      customerId,
      filter,
    );

    const todayAppointment = appointments?.find((appointment) =>
      appointment.date.toISOString().slice(0, 10) === currentDate && !appointment.parentId);

    if (!todayAppointment) {
      return {
        status: AppointmentStatus.NO_APPOINTMENT,
        appointment: appointments?.[0],
      };
    }

    const appointmentDate = todayAppointment.date.toISOString().slice(0, 10);
    const shiftStartTime = todayAppointment.shift.start.toISOString().slice(11, 19);

    const timezonePart = datetime.split(' ').pop();
    const timezoneOffset = moment.parseZone(timezonePart).utcOffset();

    const shiftStartDateTime = moment(`${appointmentDate}T${shiftStartTime}`).utcOffset(timezoneOffset, true);
    const shiftEndDateTime = moment(`${appointmentDate}T${shiftStartTime}`).utcOffset(timezoneOffset, true);

    const startTimeOnTime = shiftStartDateTime.clone().subtract(20, 'minutes');
    const endTimeOnTime = shiftEndDateTime.clone().add(20, 'minutes');

    if (momentDateTime.isBetween(startTimeOnTime, endTimeOnTime, null, '[]')) {
      return {
        status: AppointmentStatus.ON_TIME,
        appointment: todayAppointment,
      };
    }
    if (momentDateTime.isBefore(startTimeOnTime)) {
      return {
        status: AppointmentStatus.EARLY_TIME,
        appointment: todayAppointment,
      };
    }
    return {
      status: AppointmentStatus.OFF_TIME,
      appointment: todayAppointment,
    };
  }

  async markAsArrived(platformId: number, appointmentId: number, arrivalTime: string) {
    return this.appointmentsRepository.updateStatus(platformId, appointmentId, arrivalTime);
  }

  async markAsNotArrived(platformId: number, appointmentId: number) {
    return this.appointmentsRepository.markNotArrived(platformId, appointmentId);
  }

  async markAsLate(platformId: number, appointmentId: number) {
    return this.appointmentsRepository.markLate(platformId, appointmentId);
  }

  async getAppointmentByCustomerId(platformId: number, customerId: number, date: Date, branchId: number) {
    return this.appointmentsRepository.getAppointmentByCustomerId(platformId, customerId, date, branchId);
  }
}
