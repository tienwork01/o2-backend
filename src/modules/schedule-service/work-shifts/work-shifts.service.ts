import moment from 'moment-timezone';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Injectable } from '@nestjs/common';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { CreateWorkShiftParams } from './dtos/create-work-shift.dto';
import { FilterWorkScheduleDto } from './dtos/filter-work-shift.dto';
import { UpdateWorkShiftDto } from './dtos/update-work-shift.dto';
import { WorkShiftsRepository } from './work-shifts.repository';
import { FilterWorkShiftAvailabilityDto } from './dtos/filter-work-shift-availability.dto';
import { FilterMonthlyAvailabilityDto } from './dtos/filter-monthly-availability';

@Injectable()
export class WorkShiftsService {
  constructor(private readonly workShiftsRepository: WorkShiftsRepository) { }

  // private async getDaysInMonth(year: number, month: number) {
  //   console.log(year, month);
  //   const startOfMonth = moment().year(year).month(month - 1).startOf('month');
  //   const daysInMonth = startOfMonth.daysInMonth();

  //   const daysArray = [];

  //   for (let i = 0; i < daysInMonth; i += 1) {
  //     daysArray.push(startOfMonth.clone().add(i, 'days').format('YYYY-MM-DD'));
  //   }

  //   return daysArray;
  // }

  private async getDaysInMonth(year: number, month: number) {
    // Bỏ console.log vì không cần thiết
    const startOfMonth = moment()
      .tz(TIMEZONE_VN)
      .year(year)
      .month(month - 1)
      .startOf('month')
      .startOf('day');

    const daysInMonth = startOfMonth.daysInMonth();
    const daysArray = [];

    for (let i = 0; i < daysInMonth; i += 1) {
      daysArray.push(startOfMonth.clone().add(i, 'days').format('YYYY-MM-DD'));
    }

    return daysArray;
  }

  async getListWorkShifts(platformId: number, page: number, pageSize: number, filter: FilterWorkScheduleDto) {
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const listWorkShift = await this.workShiftsRepository.getListWorkShifts(platformId, offset, limit, filter?.isActive);
    const activeWorkShiftCount = await this.workShiftsRepository.count(platformId, [true]);

    const count = await this.workShiftsRepository.count(platformId, filter?.isActive);

    return {
      page,
      pageSize: limit,
      totalPage: Math.ceil(count / limit),
      count,
      items: listWorkShift,
      activeWorkShiftCount,
    };
  }

  async createWorkShift(platformId: number, data: CreateWorkShiftParams) {
    const { start, end, isActive } = data;

    if (start > end) {
      throw new BaseException(Errors.WORK_SHIFT.INVALID_WORK_SHIFT);
    }

    if (isActive) {
      const totalOverlapWorkShiftTime = await this.workShiftsRepository.countOverlapWorkShiftTime(platformId, start, end);
      if (totalOverlapWorkShiftTime > 0) {
        throw new BaseException(
          Errors.WORK_SHIFT.OVERLAP_TIME,
        );
      }
    }

    return this.workShiftsRepository.create({
      ...data,
      platformId,
    });
  }

  async updateWorkShift(platformId: number, id: number, data: UpdateWorkShiftDto) {
    const workShift = await this.workShiftsRepository.findOne(id);

    if (!workShift) {
      throw new BaseException(Errors.WORK_SHIFT.WORK_SHIFT_NOT_FOUND);
    }

    // If enabled, check overlap, if disabled, update immediately
    if (data.isActive) {
      const totalOverlapWorkShiftTime = await this.workShiftsRepository
        .countOverlapWorkShiftTime(platformId, workShift.start, workShift.end);

      if (totalOverlapWorkShiftTime > 0) {
        throw new BaseException(
          Errors.WORK_SHIFT.OVERLAP_TIME,
        );
      }
    }

    return this.workShiftsRepository.update(platformId, id, data);
  }

  async getAvailabilityWorkShiftsForSchedule(platformId: number, filter: FilterWorkShiftAvailabilityDto) {
    const dayFromSunday = moment(filter.date).tz(TIMEZONE_VN).day();
    return this.workShiftsRepository.getAvailabilityWorkShifts(platformId, dayFromSunday, filter, true);
  }

  async getAvailabilityWorkShifts(platformId: number, filter: FilterWorkShiftAvailabilityDto) {
    const dayFromSunday = moment(filter.date).tz(TIMEZONE_VN).day();
    const result = await this.workShiftsRepository.getAvailabilityWorkShifts(platformId, dayFromSunday, filter);

    return result;
  }

  async getActiveWorkShifts(platformId: number) {
    return this.workShiftsRepository.findActiveWorkShifts(platformId);
  }

  async getMonthlyAvailability(platformId: number, filter: FilterMonthlyAvailabilityDto) {
    const datesInMonth = await this.getDaysInMonth(filter.year, filter.month);

    const availabilityPromises = datesInMonth.map(async (date) => {
      const dayFromSunday = moment(date).day();
      const dailyAvailability = await this.workShiftsRepository.getAvailabilityWorkShifts(platformId, dayFromSunday, {
        ...filter,
        date: new Date(date),
      });

      const hasAvailableSlot = dailyAvailability.some((shift) => shift.currentSlot < shift.maxSlot);
      return hasAvailableSlot ? date : null;
    });

    const availableDates = await Promise.all(availabilityPromises);

    return availableDates.filter((date) => date !== null);
  }

  async getWorkShiftById(platformId: number, id: number) {
    return this.workShiftsRepository.findWorkShiftById(platformId, id);
  }
}
