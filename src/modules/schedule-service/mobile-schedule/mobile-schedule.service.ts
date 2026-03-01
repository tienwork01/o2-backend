import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { BaseException } from '@n-exceptions';
import {
  AppointmentStatusNames, Errors, MOBILE_USERS_TITLE_NAME, TITLES,
} from '@n-constants';
import {
  FindStaffByIdRequest, FindStaffByIdResponse, GetListActiveStaffIdsByIdsRequest, GetListActiveStaffIdsByIdsResponse,
} from '@n-protos/gen/src/protos/auth-services_pb';
import { firstValueFrom } from 'rxjs';
import { GetUserDto } from '@n-dtos';
import { formatShiftTime } from '@n-utils/format-shift.util';
import { GetListVisitsByCustomerIdSearchStaffNameRequest, GetListVisitsByCustomerIdSearchStaffNameResponse } from '@n-protos/gen/src/protos/clinic-services_pb';
import { CategoryType, Prisma } from '@prisma/client';
import { makePaginationResponse } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { CREATOR } from '@n-constants/common.constant';
import moment from 'moment';
import { MobileScheduleRepository } from './mobile-schedule.repository';
import { FilterMobileScheduleDto } from './dto/filter-mobile-schedule.dto';
import { FilterMobileAppointmentDto } from './dto/filter-mobile-appointment.dto';
import { FilterMobileAvailableShiftsDto, FilterMobileAvailableStaffsDto, type FilterMobileAvailableStaffsParams } from './dto/filter-mobile-available-shifts.dto';
import { CategoriesServices } from '../categories/categories.service';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';
import { CategoriesRepository } from '../categories/categories.repository';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { FilterMobileAvailableDatesDto } from './dto/filter-mobile-available-dates.dto';
import { AppointmentsService } from '../appointments/appointments.service';
import { CreateAppointmentsService } from '../appointments/create-appointments.service';
import { UpdateAppointmentsService } from '../appointments/update-appointments.service';

@Injectable()
export class MobileScheduleService {
  private authGrpcClient;

  private clinicClient;

  constructor(
    private readonly mobileScheduleRepository: MobileScheduleRepository,
    private readonly categoriesServices: CategoriesServices,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly productServiceSettingsRepository: ProductServiceSettingsRepository,
    private readonly appointmentsService: AppointmentsService,
    private readonly createAppointmentsService: CreateAppointmentsService,
    private readonly updateAppointmentsService: UpdateAppointmentsService,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  onModuleInit() {
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
  }

  async getListScheduleByUserId(platformId: number, filter: FilterMobileScheduleDto) {
    const { staffId, date } = filter;

    if (!staffId) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }

    await this.checkStaffExistence(platformId, staffId);

    const listSchedule = await this.mobileScheduleRepository.findScheduleByUserIdAndDate(platformId, staffId, date);

    const listScheduleWithFormattedShiftTime = listSchedule.map((schedule) => {
      const { shift } = schedule;
      const formattedStartTime = formatShiftTime(shift.start);
      const formattedEndTime = formatShiftTime(shift.end);
      return { ...schedule, shift: { start: formattedStartTime, end: formattedEndTime } };
    });

    return listScheduleWithFormattedShiftTime;
  }

  async getListProductService(platformId: number) {
    const productServices = await this.mobileScheduleRepository.findProductServicesByPlatformId(platformId);

    const titleIds = productServices.flatMap((ps) =>
      ps.productServiceSetting.requiredTitleIds
    );

    const titles = await this.mobileScheduleRepository.findTitleByIds(
      platformId,
      Array.from(new Set(titleIds))
    );

    const result = productServices.map((ps) => ({
      id: ps.id,
      name: ps.name,
      color: ps.color,
      isActive: ps.isActive,
      description: ps.description,
      metadata: ps.metadata,
      requiredTitles: titles.filter((t) => ps.productServiceSetting.requiredTitleIds.includes(t.id))
        .map((t) => ({
          id: t.id,
          name: t.name,
        })),
      updatedAt: ps.updatedAt,
      createdAt: ps.createdAt,
    }));

    return result;
  }

  async getListAvailableDates(platformId: number, filter: FilterMobileAvailableDatesDto) {
    const { staffId } = filter;

    const today = new Date();
    const after14Days = new Date(new Date().setDate(today.getDate() + 13));

    if (!staffId) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }

    await this.checkStaffExistence(platformId, staffId);

    const availableDates = await this.mobileScheduleRepository.findScheduleByUserId(platformId, staffId, today, after14Days);

    const defaultDates = [];
    const currentDate = new Date(today);

    while (currentDate <= after14Days) {
      defaultDates.push({
        date: new Date(currentDate),
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    const listAvailableDates = defaultDates.map((item) => ({
      date: item.date.toISOString().split('T')[0],
      isAvailable: !!availableDates?.find((schedule) => schedule.date.toISOString().split('T')[0] === item.date.toISOString().split('T')[0]),
    }));

    return listAvailableDates;
  }

  async getListAppointmentByCustomerId(customer: GetUserDto, filter: FilterMobileAppointmentDto) {
    const { platformId, id: customerId } = customer;

    const listAppointment = await this.mobileScheduleRepository.findAppointmentsByCustomerId(platformId, customerId, filter);

    const formattedListAppointment = listAppointment.map((item) => {
      const shiftStart = formatShiftTime(item.shiftStart);
      const shiftEnd = formatShiftTime(item.shiftEnd);

      const findDoctor = item?.participants?.find(
        (participant) => participant.titleName === TITLES.DOCTOR || participant.titleName === TITLES.DOCTOR_CHIEF,
      );

      const doctor = findDoctor ? {
        id: findDoctor.id,
        name: findDoctor.staffName,
        phone: findDoctor.staffPhone,
        avatarUrl: findDoctor.staffAvatarUrl,
        title: {
          id: findDoctor.titleId,
          name: findDoctor.titleName,
        },
      } : null;

      const findNurses = item?.participants?.filter(
        (participant) => participant.titleName === TITLES.NURSE || participant.titleName === TITLES.NURSE_CHIEF,
      );

      const nurses = findNurses ? findNurses.map((nurse) => ({
        id: nurse.id,
        name: nurse.staffName,
        phone: nurse.staffPhone,
        avatarUrl: nurse.staffAvatarUrl,
        title: {
          id: nurse.titleId,
          name: nurse.titleName,
        },
      })) : [];

      return {
        id: item.id,
        date: item.date,
        customerId: item.customerId,
        branch: {
          id: item.branchId,
          name: item.branchName,
          address: item.branchAddress,
          metadata: item.branchMetadata,
        },
        productService: {
          id: item.productServiceId,
          name: item.productServiceName,
        },
        shift: {
          id: item.shiftId,
          start: shiftStart,
          end: shiftEnd,
        },
        doctor,
        nurses,
        status: {
          id: item.statusId,
          name: item.statusName,
        },
      };
    });

    return formattedListAppointment;
  }

  async getListUpcomingAppointmentByCustomerId(customer: GetUserDto, filter: FilterMobileAppointmentDto) {
    const { platformId, id: customerId } = customer;

    const listAppointment = await this.mobileScheduleRepository.findUpcomingAppointmentsByCustomerId(platformId, customerId, filter);

    const formattedListAppointment = listAppointment.map((item) => {
      const shiftStart = formatShiftTime(item.shiftStart);
      const shiftEnd = formatShiftTime(item.shiftEnd);

      const findDoctor = item?.participants?.find(
        (participant) => participant.titleName === TITLES.DOCTOR || participant.titleName === TITLES.DOCTOR_CHIEF,
      );

      const doctor = findDoctor ? {
        id: findDoctor.id,
        name: findDoctor.staffName,
        phone: findDoctor.staffPhone,
        avatarUrl: findDoctor.staffAvatarUrl,
        title: {
          id: findDoctor.titleId,
          name: findDoctor.titleName,
        },
      } : null;

      const findNurses = item?.participants?.filter(
        (participant) => participant.titleName === TITLES.NURSE || participant.titleName === TITLES.NURSE_CHIEF,
      );

      const nurses = findNurses ? findNurses.map((nurse) => ({
        id: nurse.id,
        name: nurse.staffName,
        phone: nurse.staffPhone,
        avatarUrl: nurse.staffAvatarUrl,
        title: {
          id: nurse.titleId,
          name: nurse.titleName,
        },
      })) : [];

      return {
        id: item.id,
        date: item.date,
        customerId: item.customerId,
        branch: {
          id: item.branchId,
          name: item.branchName,
          address: item.branchAddress,
          metadata: item.branchMetadata,
        },
        productService: {
          id: item.productServiceId,
          name: item.productServiceName,
        },
        shift: {
          id: item.shiftId,
          start: shiftStart,
          end: shiftEnd,
        },
        doctor,
        nurses,
        status: {
          id: item.statusId,
          name: item.statusName,
        },
      };
    });

    return formattedListAppointment;
  }

  async createAppointmentByAppointmentsService(customer: GetUserDto, data: CreateAppointmentDto) {
    const {
      platformId,
      id: customerId,
      name: customerName,
      phone: customerPhone,
      avatarUrl: customerAvatarUrl,
    } = customer;

    const { participants, ...rest } = data;

    const statuses = await this.mobileScheduleRepository.getAppointmentStatuses(platformId);

    const defaultStatus = statuses.find((status) => status.name === AppointmentStatusNames.NOT_ARRIVED);

    const canceledStatus = statuses.find((status) => status.name === AppointmentStatusNames.CANCELED);

    if (!defaultStatus || !canceledStatus) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.APPOINTMENT_STATUS_NOT_FOUND);
    }

    await this.validateDateAndShift(platformId, rest.branchId, rest.date, rest.shiftId, participants.map((item) => item.staffId));

    const appointmentData = {
      ...rest,
      platformId,
      customerId,
      customerName,
      customerPhone,
      customerAvatarUrl,
      creatorId: CREATOR.MOBILE_APP.id,
      creatorName: CREATOR.MOBILE_APP.name,
      creatorPhone: CREATOR.MOBILE_APP.phone,
      creatorAvatarUrl: customerAvatarUrl,
      statusId: defaultStatus.id,
      participants,
    };

    const result = await this.createAppointmentsService.create(customer, appointmentData);

    return result;
  }

  async createAppointment(customer: GetUserDto, data: CreateAppointmentDto) {
    const {
      platformId,
      id: customerId,
      name: customerName,
      phone: customerPhone,
      avatarUrl: customerAvatarUrl,
    } = customer;

    const { participants, ...rest } = data;

    const statuses = await this.mobileScheduleRepository.getAppointmentStatuses(platformId);

    const defaultStatus = statuses.find((status) => status.name === AppointmentStatusNames.NOT_ARRIVED);

    const canceledStatus = statuses.find((status) => status.name === AppointmentStatusNames.CANCELED);

    if (!defaultStatus || !canceledStatus) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.APPOINTMENT_STATUS_NOT_FOUND);
    }

    const appointmentData: Prisma.ScheduleServiceAppointmentUncheckedCreateWithoutParticipantsInput = {
      ...rest,
      platformId,
      customerId,
      customerName,
      customerPhone,
      customerAvatarUrl,
      creatorId: customerId,
      creatorName: customerName,
      creatorPhone: customerPhone,
      creatorAvatarUrl: customerAvatarUrl,
      statusId: defaultStatus.id,
    };

    const result = await this.txHost.withTransaction(async () => {
      await this.mobileScheduleRepository.updateStatusAppointmentsByCustomerId(platformId, customerId, canceledStatus.id);
      const appointment = await this.mobileScheduleRepository.createAppointment(platformId, appointmentData, participants);
      return appointment;
    });

    return result;
  }

  async updateAppointment(customer: GetUserDto, appointmentId: number, data: UpdateAppointmentDto) {
    const { platformId } = customer;

    const existedAppointment = await this.mobileScheduleRepository.findAppointmentById(platformId, appointmentId);

    if (!existedAppointment) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.APPOINTMENT_NOT_FOUND);
    }

    if (existedAppointment.status.name === AppointmentStatusNames.LATE) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.LATE_APPOINTMENT_CANNOT_UPDATE);
    }

    const { participants, ...rest } = data;

    const appointment = await this.updateAppointmentsService.updateAppointment(appointmentId, customer, {
      ...rest,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAvatarUrl: customer.avatarUrl,
      participants,
    });

    return appointment;
  }

  async getAppointmentById(customer: GetUserDto, appointmentId: number) {
    const { platformId } = customer;

    const appointment = await this.mobileScheduleRepository.findAppointmentById(platformId, appointmentId);

    return appointment;
  }

  async cancelAppointment(customer: GetUserDto, appointmentId: number) {
    const { platformId, id: customerId } = customer;

    const statuses = await this.mobileScheduleRepository.getAppointmentStatuses(platformId);

    const canceledStatus = statuses.find((status) => status.name === AppointmentStatusNames.CANCELED);

    const arrivedStatus = statuses.find((status) => status.name === AppointmentStatusNames.ARRIVED);

    if (!canceledStatus) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.CANCEL_APPOINTMENT_FAILED);
    }

    const appointment = await this.mobileScheduleRepository.findAppointmentByIdAndCustomerId(platformId, appointmentId, customerId);

    if (!appointment) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.APPOINTMENT_NOT_FOUND);
    }

    if (appointment.statusId === canceledStatus.id) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.APPOINTMENT_ALREADY_CANCELED);
    }

    if (appointment.statusId === arrivedStatus.id) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.ARRIVED_APPOINTMENT_CANNOT_CANCEL);
    }

    return this.mobileScheduleRepository.updateAppointment(platformId, appointmentId, { statusId: canceledStatus.id });
  }

  private async checkStaffExistence(platformId: number, staffId: number) {
    const findStaffByIdRequest = new FindStaffByIdRequest({
      platformId,
      staffIds: [staffId],
    });
    const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
    const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
    const staff = result.staffs[0];
    if (!staff) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }
  }

  async getListAvailableShifts(platformId: number, filter: FilterMobileAvailableShiftsDto) {
    const { branchId, productServiceId, date } = filter;

    const dateAfter14Days = new Date();
    dateAfter14Days.setDate(dateAfter14Days.getDate() + 13);
    if (date > dateAfter14Days) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.INVALID_DATE_AFTER_14_DAYS);
    }

    await this.categoriesServices.checkValidCategories(platformId, [branchId], 'branch');

    await this.categoriesServices.checkValidCategories(platformId, [productServiceId], 'product_service');

    const [listShifts,
      // listShiftIdsWithAvailableScheduleStaffs,
      listShiftIdsWithAvailableSlotSettings] = await Promise.all([
        this.getListShifts(platformId),
        // this.getListShiftIdsWithAvailableScheduleStaffs(platformId, filter),
        this.getListShiftIdsWithAvailableSlotSettings(platformId, filter),
      ]);

    const isDateBeforeCurrentDate = moment(date).tz(TIMEZONE_VN).startOf('day').isBefore(moment().tz(TIMEZONE_VN).startOf('day'));

    const isDateToday = moment(date).tz(TIMEZONE_VN).startOf('day').isSame(moment().tz(TIMEZONE_VN).startOf('day'));

    const availableShifts = listShifts.map((shift) => {
      // const isAvailableScheduleStaffs = listShiftIdsWithAvailableScheduleStaffs.includes(shift.id);
      const isAvailableSlotSettings = listShiftIdsWithAvailableSlotSettings.includes(shift.id);

      const isShiftAfterCurrentTimeAtLeast30Min = this.checkShiftAfterCurrentDateTimeAtLeast30Min(shift);

      const isValidTime = (!isDateBeforeCurrentDate && !isDateToday) || (isDateToday && isShiftAfterCurrentTimeAtLeast30Min);

      return {
        id: shift.id,
        start: formatShiftTime(shift.start),
        end: formatShiftTime(shift.end),
        // isAvailable: isAvailableScheduleStaffs && isAvailableSlotSettings,
        isAvailable: isAvailableSlotSettings && isValidTime,
      };
    })?.filter((item) => item.isAvailable);

    return availableShifts;
  }

  private async getListShifts(platformId: number) {
    const listShifts = await this.mobileScheduleRepository.findShifts(platformId);
    return listShifts;
  }

  private async getListShiftIdsWithAvailableScheduleStaffs(platformId: number, filter: FilterMobileAvailableShiftsDto) {
    const { productServiceId } = filter;

    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(platformId, productServiceId);

    if (!productServiceSetting) {
      return [];
    }

    const titleIds = productServiceSetting.requiredTitleIds;

    const listShiftIds = await this.mobileScheduleRepository
      .findShiftsWithAvailableScheduleStaffs(platformId, filter.branchId, titleIds, filter.date);

    const listShiftIdsWithAvailableScheduleStaffs = listShiftIds.filter((item) => Number(item.titleCount) === titleIds.length)?.map((item) => item.shiftId);

    return listShiftIdsWithAvailableScheduleStaffs;
  }

  private async getListShiftIdsWithAvailableSlotSettings(platformId: number, filter: FilterMobileAvailableShiftsDto) {
    const [slotSettings, countAppointments] = await Promise.all([
      this.mobileScheduleRepository.findSlotSettingsByProductServiceId(platformId, filter.branchId, filter.productServiceId, filter.date),
      this.mobileScheduleRepository.countAppointmentsEachShift(platformId, filter.branchId, filter.productServiceId, filter.date),
    ]);

    const listShiftsWithAvailableSlotSettings = slotSettings.filter((slotSetting) => {
      const countAppointment = countAppointments.find((appointment) => appointment.shiftId === slotSetting.shiftId);
      return countAppointment ? countAppointment?.customerCount < slotSetting.maxSlot : true;
    })?.map((item) => item.shiftId);

    return listShiftsWithAvailableSlotSettings;
  }

  // AVAILABLE SCHEDULE STAFFS
  public async getListAvailableDoctors(customer: GetUserDto, filter: FilterMobileAvailableStaffsDto) {
    const { platformId, id: customerId } = customer;

    const titleIds = await this.getTitleIdsFromTitleName(platformId, MOBILE_USERS_TITLE_NAME.DOCTOR);

    const listLastExaminationDate = await this.getListVisitsByCustomerId(platformId, customerId, {
      titleIds,
      titleName: MOBILE_USERS_TITLE_NAME.DOCTOR,
      search: filter.search,
      branchId: filter.branchId,
    });

    const listScheduledStaffs = await this.getListScheduledStaffs(platformId, titleIds, filter, listLastExaminationDate?.map((item) => item.staffId));

    const result = this.processStaffsWithLastExaminationDate(listScheduledStaffs, listLastExaminationDate, { appendRecentUsers: filter.page === 1, pageSize: filter.pageSize, onlyRecentUsers: false });

    return makePaginationResponse(result, filter.page, filter.pageSize, 0);
  }

  public async getListAvailableNurses(customer: GetUserDto, filter: FilterMobileAvailableStaffsDto) {
    const { platformId, id: customerId } = customer;

    const { date, branchId } = filter;

    const dayFromSunday = moment(date).tz(TIMEZONE_VN).day();

    const isDateBeforeCurrentDate = moment(date).tz(TIMEZONE_VN).startOf('day').isBefore(moment().tz(TIMEZONE_VN).startOf('day'));
    const isDateToday = moment(date).tz(TIMEZONE_VN).startOf('day').isSame(moment().tz(TIMEZONE_VN).startOf('day'));

    if (isDateToday) {
      const isValidTimeRegardingNurse = await this.checkValidTimeRegardingNurse(platformId, true, dayFromSunday, branchId);

      if (!isValidTimeRegardingNurse) {
        return {
          ...makePaginationResponse([], filter.page, filter.pageSize, 0),
          message: 'Để đặt lịch hẹn trong ngày gặp nhân viên CSD cụ thể, bạn cần đặt hẹn <strong>trước thời gian bắt đầu hoạt động</strong> của phòng khám ',
        };
      }
    } else if (isDateBeforeCurrentDate) {
      return {
        ...makePaginationResponse([], filter.page, filter.pageSize, 0),
        message: 'Không thể đặt lịch hẹn trước cho ngày đã qua',
      };
    }

    const titleIds = await this.getTitleIdsFromTitleName(platformId, MOBILE_USERS_TITLE_NAME.NURSE);

    const listScheduledStaffs = await this.getListScheduledStaffs(platformId, titleIds, filter);
    const listLastExaminationDate = await this.getListVisitsByCustomerId(platformId, customerId, {
      titleIds,
      titleName: MOBILE_USERS_TITLE_NAME.NURSE,
      search: filter.search,
      branchId: filter.branchId,
    });

    const result = this.processStaffsWithLastExaminationDate(listScheduledStaffs, listLastExaminationDate, {
      appendRecentUsers: filter.page === 1,
      pageSize: filter.pageSize,
      onlyRecentUsers: !filter.search,
    });

    return {
      ...makePaginationResponse(result, filter.page, filter.pageSize, 0),
      message: '',
    };
  }

  private async getListScheduledStaffs(platformId: number, titleIds: number[], filter: FilterMobileAvailableStaffsDto, exceptStaffIds?: number[]) {
    const listStaffs = await this.mobileScheduleRepository.findScheduledStaffs(platformId, titleIds, filter, exceptStaffIds);

    if (listStaffs?.length > 0) {
      const scheduleSettings = await this.mobileScheduleRepository.getScheduleSettingsByTitleIds(platformId, titleIds);

      const maxUsageShifts = scheduleSettings.filter((setting) => listStaffs.some((staff) => staff.titleId === setting.titleId))
        .reduce((acc, curr) => {
          if (!acc) return curr;
          return acc.shiftsCount > curr.shiftsCount ? acc : curr;
        })?.shiftsCount ?? 0;

      const shiftIds = Array.from({ length: maxUsageShifts }, (_, index) => filter.shiftId + index);

      const countAppointmentsGroupByStaffs = await this.mobileScheduleRepository
        .countAppointmentsGroupByStaffs(platformId, filter.branchId, filter.date, shiftIds, listStaffs.map((item) => item.staffId));

      const result = listStaffs.filter((item) => {
        const scheduleSetting = scheduleSettings.find((setting) => setting.titleId === item.titleId);
        const countAppointment = countAppointmentsGroupByStaffs.find((appointment) => appointment.staffId === item.staffId);

        if (!scheduleSetting) return true;
        if (countAppointment) {
          return countAppointment.customerCount < scheduleSetting.maxNumberOfCustomers;
        }
        return true;
      });

      const getListActiveStaffIdsByIds = this.authGrpcClient.getListActiveStaffIdsByIds(
        new GetListActiveStaffIdsByIdsRequest({
          platformId,
          staffIds: result.map((item) => item.staffId),
        }),
      );

      const response = new GetListActiveStaffIdsByIdsResponse(await firstValueFrom(getListActiveStaffIdsByIds));

      const { activeStaffIds } = response;

      const activeStaffs = result.filter((item) => activeStaffIds.includes(item.staffId));

      return activeStaffs;
    }

    return [];
  }

  private processStaffsWithLastExaminationDate(
    staffs: {
      staffId: number;
      staffName: string;
      staffPhone: string;
      staffAvatarUrl?: string;
      titleId: number;
    }[],
    listLastExaminationDate: {
      staffId: number;
      staffName: string;
      titleId: number;
      date: string;
    }[],
    options: {
      appendRecentUsers: boolean;
      pageSize: number;
      onlyRecentUsers: boolean;
    },
  ) {
    const { appendRecentUsers, onlyRecentUsers } = options;
    const DEFAULT_NUMBER_OF_RECENT_STAFFS = 10;

    // Tạo map để tra cứu nhanh thông tin từ danh sách staffs
    const staffsMap = new Map(
      staffs?.map((staff) => [
        staff.staffId,
        {
          staffName: staff.staffName,
          staffPhone: staff.staffPhone,
          staffAvatarUrl: staff.staffAvatarUrl,
          titleId: staff.titleId,
        },
      ]),
    );

    // Lọc listLastExaminationDate chỉ lấy những staff có trong staffs
    const filteredLastExamination = listLastExaminationDate?.filter((item) =>
      staffsMap.has(item.staffId));

    // Tạo map cho listLastExaminationDate đã được lọc để tìm kiếm nhanh
    const lastExaminationMap = new Map(
      filteredLastExamination?.map((item) => [
        item.staffId,
        {
          staffName: item.staffName,
          titleId: item.titleId,
          date: item.date,
        },
      ]),
    );

    if (appendRecentUsers) {
      // Trường hợp true: Chỉ lấy một số lượng nhất định staff gần đây

      // Xử lý staff có trong listLastExaminationDate và có trong staffs
      const recentStaffs = filteredLastExamination
        .map((item) => {
          const staffInfo = staffsMap.get(item.staffId);
          if (!staffInfo) return null; // Safety check
          return {
            id: item.staffId,
            name: staffInfo.staffName, // Sử dụng tên từ staffInfo thay vì item
            phone: staffInfo.staffPhone,
            avatarUrl: staffInfo.staffAvatarUrl,
            titleId: staffInfo.titleId, // Sử dụng titleId từ staffInfo
            lastExaminationDate: item.date,
          };
        })
        .filter(Boolean); // Loại bỏ các giá trị null

      // Nếu số lượng staff gần đây đã đủ hoặc vượt quá số lượng cần thiết
      if (recentStaffs.length >= DEFAULT_NUMBER_OF_RECENT_STAFFS) {
        return recentStaffs.slice(0, DEFAULT_NUMBER_OF_RECENT_STAFFS);
      }

      if (onlyRecentUsers) {
        return recentStaffs;
      }

      // Nếu chưa đủ, bổ sung thêm từ danh sách staffs
      const additionalStaffsNeeded = DEFAULT_NUMBER_OF_RECENT_STAFFS - recentStaffs.length;

      // Lọc ra những staff chưa có trong listLastExaminationDate
      const additionalStaffs = staffs
        .filter((staff) => !lastExaminationMap.has(staff.staffId))
        .slice(0, additionalStaffsNeeded)
        .map((staff) => ({
          id: staff.staffId,
          name: staff.staffName,
          phone: staff.staffPhone,
          avatarUrl: staff.staffAvatarUrl,
          titleId: staff.titleId,
          lastExaminationDate: null,
        }));

      // Kết hợp hai danh sách
      return [...recentStaffs, ...additionalStaffs];
    }
    // Trường hợp false: Lấy tất cả staff, nhưng sắp xếp những staff có trong listLastExaminationDate lên đầu

    // Chia staffs thành hai mảng: có trong lastExamination và không có
    const staffsWithLastExam = [];
    const staffsWithoutLastExam = [];

    staffs.forEach((staff) => {
      const lastExamInfo = lastExaminationMap.get(staff.staffId);

      const transformedStaff = {
        id: staff.staffId,
        name: staff.staffName,
        phone: staff.staffPhone,
        avatarUrl: staff.staffAvatarUrl,
        titleId: staff.titleId,
        lastExaminationDate: lastExamInfo?.date || null,
      };

      if (lastExamInfo) {
        staffsWithLastExam.push(transformedStaff);
      } else {
        staffsWithoutLastExam.push(transformedStaff);
      }
    });

    // Sắp xếp staffsWithLastExam theo thời gian gần nhất
    staffsWithLastExam.sort((a, b) => {
      if (!a.lastExaminationDate) return 1;
      if (!b.lastExaminationDate) return -1;
      return new Date(b.lastExaminationDate).getTime() - new Date(a.lastExaminationDate).getTime();
    });

    // Kết hợp hai mảng, với staffsWithLastExam ở đầu
    return [...staffsWithLastExam, ...staffsWithoutLastExam];
  }

  private async getListVisitsByCustomerId(platformId: number, customerId: number, filter: FilterMobileAvailableStaffsParams) {
    try {
      const request = new GetListVisitsByCustomerIdSearchStaffNameRequest({
        platformId,
        customerId,
        titleName: filter.titleName,
        searchStaffName: filter.search,
        titleIds: filter.titleIds,
        branchId: filter.branchId,
      });

      const { staffs } = new GetListVisitsByCustomerIdSearchStaffNameResponse(
        await firstValueFrom(this.clinicClient.getListVisitsByCustomerIdSearchStaffName(request)),
      );

      return staffs;
    } catch (error) {
      throw new BaseException(Errors.MOBILE_USERS.GET_LIST_VISITS_BY_CUSTOMER_ID_FAILED);
    }
  }

  private async getTitleIdsFromTitleName(platformId: number, titleName: string) {
    const titleCategories = await this.categoriesRepository.getCategories(platformId, CategoryType.title);

    const titleIds: number[] = [];

    switch (titleName) {
      case MOBILE_USERS_TITLE_NAME.DOCTOR: {
        const doctorCategory = titleCategories.find((category) => category.name === TITLES.DOCTOR);
        if (doctorCategory) {
          titleIds.push(doctorCategory.id);
        }
        const doctorChiefCategory = titleCategories.find((category) => category.name === TITLES.DOCTOR_CHIEF);

        if (doctorChiefCategory) {
          titleIds.push(doctorChiefCategory.id);
        }
        break;
      }

      case MOBILE_USERS_TITLE_NAME.NURSE: {
        const nurseCategory = titleCategories.find((category) => category.name === TITLES.NURSE);
        if (nurseCategory) {
          titleIds.push(nurseCategory.id);
        } else {
          throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
        }
        const nurseChiefCategory = titleCategories.find((category) => category.name === TITLES.NURSE_CHIEF);
        if (nurseChiefCategory) {
          titleIds.push(nurseChiefCategory.id);
        } else {
          throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
        }
        break;
      }
      default: {
        throw new BaseException(Errors.MOBILE_USERS.INVALID_TITLE_NAME);
      }
    }

    return titleIds;
  }

  checkShiftAfterCurrentDateTimeAtLeast30Min(shift: { start: Date }) {
    const isShiftAfterCurrentTimeAtLeast30Min = moment(shift.start).utc().format('HH:mm') > moment().tz(TIMEZONE_VN)
      .add(30, 'minutes')
      .format('HH:mm');

    return isShiftAfterCurrentTimeAtLeast30Min;
  }

  async checkValidTimeRegardingNurse(platformId: number, hasNurse: boolean, dayFromSunday: number, branchId: number) {
    if (hasNurse) {
      const earliestShiftWithSlot = await this.mobileScheduleRepository.findEarliestShiftWithSlot(platformId, dayFromSunday, branchId);

      const isNowBeforeEarliestShiftWithSlot = moment().tz(TIMEZONE_VN).format('HH:mm') < moment(earliestShiftWithSlot?.start).utc().format('HH:mm');

      return isNowBeforeEarliestShiftWithSlot;
    }

    return true;
  }

  async checkNurseByStaffIds(platformId: number, staffIds: number[]) {
    const getStaffByIdRequest = new FindStaffByIdRequest({
      platformId,
      staffIds,
    });

    const getStaffByIdResponse = new FindStaffByIdResponse(await firstValueFrom(this.authGrpcClient.findStaffById(getStaffByIdRequest)));

    const hasNurse = getStaffByIdResponse.staffs.some((staff) => staff.staffTitles.some((title) => title.toLowerCase().includes('điều dưỡng')));

    return hasNurse;
  }

  async validateDateAndShift(platformId: number, branchId: number, date: Date, shiftId: number, participantIds: number[]) {
    const shift = await this.mobileScheduleRepository.findWorkShiftById(platformId, shiftId);

    const dayFromSunday = moment(date).tz(TIMEZONE_VN).day();

    const isDateBeforeCurrentDate = moment(date).tz(TIMEZONE_VN).startOf('day').isBefore(moment().tz(TIMEZONE_VN).startOf('day'));

    const isShiftAfterCurrentTimeAtLeast30Min = this.checkShiftAfterCurrentDateTimeAtLeast30Min(shift);

    const isDateToday = moment(date).tz(TIMEZONE_VN).startOf('day').isSame(moment().tz(TIMEZONE_VN).startOf('day'));

    if (participantIds.length > 0) {
      const hasNurse = await this.checkNurseByStaffIds(platformId, participantIds);

      const isValidTimeRegardingNurse = await this.checkValidTimeRegardingNurse(platformId, hasNurse, dayFromSunday, branchId);

      const isValidTime = (!isDateBeforeCurrentDate && !isDateToday) || (isDateToday && isShiftAfterCurrentTimeAtLeast30Min && isValidTimeRegardingNurse);

      if (!isValidTime) {
        throw new BaseException(Errors.MOBILE_APPOINTMENT.INVALID_DATETIME);
      }
    } else {
      const isValidTimeAfterNow = !(isDateBeforeCurrentDate || (isDateToday && !isShiftAfterCurrentTimeAtLeast30Min));

      if (!isValidTimeAfterNow) {
        throw new BaseException(Errors.MOBILE_APPOINTMENT.INVALID_DATETIME);
      }
    }
  }
}
