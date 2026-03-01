import { TITLES } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { makePaginationResponse } from '@n-utils';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { CategoryType } from '@prisma/client';
import moment from 'moment-timezone';

import { CategoriesServices } from '@n-modules/schedule-service/categories/categories.service';
import { ProductServiceSettingsRepository } from '@n-modules/schedule-service/product-service-settings/product-service-settings.repository';
import { SettingsRepository } from '@n-modules/schedule-service/settings/settings.repository';
import { WorkShiftsService } from '@n-modules/schedule-service/work-shifts/work-shifts.service';
import {
  FindStaffByIdRequest, FindStaffByIdResponse, GetListUsersRequest, GetListUsersResponse,
} from '@n-protos/gen/src/protos/auth-services_pb';
import { firstValueFrom } from 'rxjs';
import { AvailableShiftsForAppointmentsRepository } from './available-shifts-for-appointments.repository';
import { FilterAvailableStaffsDto, FilterAvailableStaffsRepositoryDto } from './dto/filter-available-staffs.dto';
import { FilterAvailableShiftsForAppointmentsParams } from './dto/filter-work-shift-availability.dto';

@Injectable()
export class AvailableShiftsForAppointmentsService implements OnModuleInit {
  private authGrpcClient;

  constructor(
    private readonly categoriesServices: CategoriesServices,
    private readonly availableShiftsForAppointmentsRepository: AvailableShiftsForAppointmentsRepository,
    private readonly productServiceSettingsRepository: ProductServiceSettingsRepository,
    private readonly settingsRepository: SettingsRepository,
    private readonly workShiftServices: WorkShiftsService,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
  }

  async getListAvailableShiftsForAppointments(
    platformId: number,
    filter: FilterAvailableShiftsForAppointmentsParams,
  ): Promise<{
      staffTitleIdsWithAppointmentSlots?: {
        titleId: number;
        customerCount: number;
        maxNumberOfCustomers: number;
      }[];
      isAvailable: boolean;
      isAvailableWithoutSlotSettings: boolean;
      id: number;
      start: Date;
      end: Date;
      currentSlot: number;
      maxSlot: number;
    }[]> {
    const {
      branchId, productServiceId, date, staffIds, oldId,
    } = filter;

    const dayFromSunday = moment(date).tz(TIMEZONE_VN).day();

    const isDateBeforeCurrentDate = moment(date).tz(TIMEZONE_VN).startOf('day').isBefore(moment().tz(TIMEZONE_VN).startOf('day'));

    const isDateToday = moment(date).tz(TIMEZONE_VN).startOf('day').isSame(moment().tz(TIMEZONE_VN).startOf('day'));

    if (isDateBeforeCurrentDate) {
      return [];
    }

    if (staffIds?.length > 0) {
      const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(platformId, productServiceId);
      const titleIdsByProductService = productServiceSetting.requiredTitleIds;
      const scheduleSettings = await this.settingsRepository.findActiveByTitleIds(platformId, titleIdsByProductService);

      const titleIdsWithMaxNumberOfCustomers = scheduleSettings?.map((setting) => ({
        titleId: setting.titleId,
        maxNumberOfCustomers: setting.maxNumberOfCustomers,
      }));

      const [
        shiftsWithSlotSettings,
        shiftsWithScheduledStaffs,
        shiftsWithAppointments,
      ] = await Promise.all([
        this.availableShiftsForAppointmentsRepository.findShiftsWithSlotSettings(platformId, dayFromSunday, filter),
        this.availableShiftsForAppointmentsRepository.findShiftsWithScheduledStaffs(platformId, {
          branchId, date, staffIds,
        }),
        this.availableShiftsForAppointmentsRepository.findShiftsWithAppointments(platformId, {
          branchId, date, staffIds,
        }, oldId),
      ]);

      const numberOfStaffs = staffIds.length;
      const scheduledStaffsMap = new Map(shiftsWithScheduledStaffs.map((item) => [item.id, item.numberOfScheduledStaffs]));

      const appointmentsMap = new Map<number, typeof shiftsWithAppointments>();
      // eslint-disable-next-line no-restricted-syntax
      for (const item of shiftsWithAppointments) {
        if (!appointmentsMap.has(item.id)) appointmentsMap.set(item.id, []);
        appointmentsMap.get(item.id)?.push(item);
      }

      const hasNurse = await this.checkNurseByStaffIds(platformId, staffIds);

      const isValidTimeRegardingNurse = await this.checkValidTimeRegardingNurse(platformId, hasNurse, dayFromSunday, branchId);

      const result = shiftsWithSlotSettings.map((shift) => {
        const shiftId = shift.id;
        const numberOfScheduledStaffs = Number(scheduledStaffsMap.get(shiftId) ?? 0);
        const isShiftHasScheduledStaffs = numberOfScheduledStaffs === numberOfStaffs;

        const staffTitleIdsWithAppointmentSlots = titleIdsWithMaxNumberOfCustomers?.map((item) => {
          const match = appointmentsMap.get(shiftId)?.find((i) => i.titleId === item.titleId);
          return {
            titleId: item.titleId,
            customerCount: match?.customerCount ?? 0,
            maxNumberOfCustomers: item.maxNumberOfCustomers,
          };
        });

        const isShiftHasAppointmentSlotsAvailable =
          (appointmentsMap.get(shiftId) || []).every((item) => item.isBlocked === false);

        const isShiftAfterCurrentTimeAtLeast30Min = this.checkShiftAfterCurrentDateTimeAtLeast30Min(shift);
        const isValidTime = (!isDateBeforeCurrentDate && !isDateToday) || (isDateToday && isShiftAfterCurrentTimeAtLeast30Min && isValidTimeRegardingNurse);

        return {
          id: shift.id,
          start: shift.start,
          end: shift.end,
          currentSlot: shift.currentSlot,
          maxSlot: shift.maxSlot,
          staffTitleIdsWithAppointmentSlots,
          isAvailable: isShiftHasScheduledStaffs
            && isShiftHasAppointmentSlotsAvailable
            && shift.currentSlot < shift.maxSlot
            && isValidTime,
          isAvailableWithoutSlotSettings: isShiftHasScheduledStaffs
            && isShiftHasAppointmentSlotsAvailable
            && isValidTime,
        };
      });

      return result;
    }

    const shifts = await this.availableShiftsForAppointmentsRepository.findShiftsWithSlotSettings(platformId, dayFromSunday, filter);
    return shifts?.map((shift) => {
      const isShiftAfterCurrentTimeAtLeast30Min = this.checkShiftAfterCurrentDateTimeAtLeast30Min(shift);

      const isValidTimeAfterNow = !(isDateBeforeCurrentDate || (isDateToday && !isShiftAfterCurrentTimeAtLeast30Min));

      return {
        ...shift,
        isAvailable: shift.currentSlot < shift.maxSlot && isValidTimeAfterNow,
        isAvailableWithoutSlotSettings: isValidTimeAfterNow,
      };
    });
  }

  async getListAvailableStaffsForAppointments(platformId: number, filter: FilterAvailableStaffsDto) {
    const {
      branchId, productServiceId, date, shiftId, staffTitleId, search, page, pageSize, appointmentId,
    } = filter;

    const titles = await this.categoriesServices.getCategories(platformId, CategoryType.title);

    const staffTitle = titles.find((title) => title.id === staffTitleId);

    const staffTitleIds: number[] = [];

    switch (staffTitle?.name) {
      case TITLES.DOCTOR: {
        const doctorTitles = titles
          .filter((title) => title.name === TITLES.DOCTOR || title.name === TITLES.DOCTOR_CHIEF);
        staffTitleIds.push(...doctorTitles.map((title) => title.id));
        break;
      }
      case TITLES.NURSE: {
        const nurseTitles = titles.filter((title) => title.name === TITLES.NURSE || title.name === TITLES.NURSE_CHIEF);
        staffTitleIds.push(...nurseTitles.map((title) => title.id));
        break;
      }
      default:
        break;
    }

    const filterRepository: FilterAvailableStaffsRepositoryDto = {
      branchId,
      date,
      search,
      limit: pageSize,
      offset: pageSize * (page - 1),
      staffTitleIds,
      appointmentId,
    };

    if (date && shiftId) {
      const dayFromSunday = moment(date).tz(TIMEZONE_VN).day();

      const isDateBeforeCurrentDate = moment(date).tz(TIMEZONE_VN).startOf('day').isBefore(moment().tz(TIMEZONE_VN).startOf('day'));
      const isDateToday = moment(date).tz(TIMEZONE_VN).startOf('day').isSame(moment().tz(TIMEZONE_VN).startOf('day'));

      const isNurse = staffTitle?.name === TITLES.NURSE;

      const isValidTimeRegardingNurse = await this.checkValidTimeRegardingNurse(platformId, isNurse, dayFromSunday, branchId);

      const isValidTime = (!isDateBeforeCurrentDate && !isDateToday) || (isDateToday && isValidTimeRegardingNurse);

      if (!isValidTime) {
        return makePaginationResponse([], page, pageSize, 0);
      }

      const subShifts = await this.getSubShiftsWithScheduleSettingAndStaffTitleId(platformId, productServiceId, staffTitleId, shiftId);
      filterRepository.shiftIds = [shiftId, ...subShifts];

      const scheduleSettings = await this.settingsRepository.findActiveByTitleIds(platformId, [staffTitleId]);
      const maxNumberOfCustomersOfTitle = scheduleSettings[0].maxNumberOfCustomers;

      const staffs = await this.availableShiftsForAppointmentsRepository.findAvailableStaffs(platformId, filterRepository, maxNumberOfCustomersOfTitle);

      return makePaginationResponse(staffs, page, pageSize, 0);
    }

    try {
      const { users, total } = new GetListUsersResponse(await firstValueFrom(this.authGrpcClient.getListUsers(new GetListUsersRequest({
        platformId,
        page,
        pageSize,
        search,
        categoryIds: [branchId, ...staffTitleIds],
        isActive: [true],
        roleIds: [],
        parentCategoryId: undefined,
      }))));

      const staffs = users.map((user) => ({
        staffId: user.id,
        username: user.name,
        phone: user.phone,
      }));

      return makePaginationResponse(staffs, page, pageSize, Number(total));
    } catch (error) {
      return makePaginationResponse([], page, pageSize, 0);
    }
  }

  async getSubShiftsWithScheduleSettingAndStaffTitleId(platformId: number, productServiceId: number, staffTitleId: number, shiftId: number) {
    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(platformId, productServiceId);

    const titleIdsByProductService = productServiceSetting.requiredTitleIds;

    const existedTitleIds = titleIdsByProductService?.filter((titleId) => titleId === staffTitleId);

    const scheduleSettings = await this.settingsRepository.findActiveByTitleIds(platformId, existedTitleIds);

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

    const activeWorkShifts = await this.workShiftServices.getActiveWorkShifts(platformId);

    const subShifts: number[] = [];

    for (let i = 1; i < customTitleIdsForAppointments.length; i += 1) {
      const currentShift = shiftId + i;
      const activeWorkShift = activeWorkShifts.find((shift) => shift.id === currentShift);
      if (!activeWorkShift) break;

      subShifts.push(activeWorkShift.id);
    }

    return subShifts;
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

  checkShiftAfterCurrentDateTimeAtLeast30Min(shift: { start: Date }) {
    const isShiftAfterCurrentTimeAtLeast30Min = moment(shift.start).utc().format('HH:mm') > moment().tz(TIMEZONE_VN)
      .add(30, 'minutes')
      .format('HH:mm');

    return isShiftAfterCurrentTimeAtLeast30Min;
  }

  async checkValidTimeRegardingNurse(platformId: number, hasNurse: boolean, dayFromSunday: number, branchId: number) {
    if (hasNurse) {
      const earliestShiftWithSlot = await this.availableShiftsForAppointmentsRepository.findEarliestShiftWithSlot(platformId, dayFromSunday, branchId);

      const isNowBeforeEarliestShiftWithSlot = moment().tz(TIMEZONE_VN).format('HH:mm') < moment(earliestShiftWithSlot?.start).utc().format('HH:mm');

      return isNowBeforeEarliestShiftWithSlot;
    }

    return true;
  }
}
