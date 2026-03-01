/* eslint-disable no-restricted-syntax */
/* eslint-disable @typescript-eslint/comma-dangle */
import { Errors } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { DateRangeDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { UsersService } from '@n-modules/auth-service/users/users.service';
import { FindStaffByIdRequest, FindStaffByIdResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import { isValidTimeFormat } from '@n-utils';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { CategoriesRepository } from '../categories/categories.repository';
import { CategoriesServices } from '../categories/categories.service';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';
import { WorkShiftsRepository } from '../work-shifts/work-shifts.repository';
import { FilterWorkScheduleDto, FilterWorkScheduleOverlapByStaffDto, ToggleWorkScheduleDto } from './dtos';
import { CreateWorkScheduleParams } from './dtos/create-work-schedule.dto';
import { TemplateWorkSchedulesParamsDto } from './dtos/template-work-schedules-params.dto';
import { WorkSchedulesRepository } from './work-schedules.repository';

@Injectable()
export class WorkSchedulesService {
  private authGrpcClient;

  constructor(
    private readonly workSchedulesRepository: WorkSchedulesRepository,
    private readonly productServiceSettingsRepository: ProductServiceSettingsRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly categoriesServices: CategoriesServices,
    private readonly workShiftsRepository: WorkShiftsRepository,
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
  }

  async toggleSchedule(platformId: number, createWorkScheduleDto: ToggleWorkScheduleDto) {
    const {
      branchId, staffId, titleId, date, shiftId, isBookable, isActive,
    } = createWorkScheduleDto;

    // check staff existence
    if (!staffId) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }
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

    const { staffName: name, staffPhone: phone, staffAvatarUrl: avatarUrl } = staff;

    // check branch existence
    const category = await this.categoriesRepository.checkCategoriesExistence([branchId], platformId);
    if (!category) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    // check shift existence
    const shift = await this.workShiftsRepository.findOne(shiftId);
    if (!shift || shift.isActive === false) {
      throw new BaseException(Errors.WORK_SHIFT.WORK_SHIFT_NOT_FOUND);
    }

    // check duplicate in other branch
    const isDuplicateScheduleOtherBranch = await this.workSchedulesRepository.isDuplicateScheduleOtherBranch({
      platformId,
      branchId,
      staffId,
      date,
      shiftId,
    });
    if (isDuplicateScheduleOtherBranch) {
      throw new BaseException(Errors.WORK_SCHEDULE.WORK_SCHEDULE_EXISTED);
    }

    // check if the record exists and is soft deleted
    const existingSchedule =
      await this.workSchedulesRepository.findOne({
        platformId,
        branchId,
        staffId,
        date,
        shiftId,
      });
    if (existingSchedule) {
      return this.workSchedulesRepository.update(+existingSchedule.id, { isBookable, isActive });
    }

    return this.workSchedulesRepository.create({
      isBookable,
      date,
      isActive,
      staffId,
      platformId,
      username: name,
      avatarUrl: avatarUrl ?? '',
      phone,
      categoryTitle: {
        connect: {
          id: titleId,
        },
      },
      categoryBranch: {
        connect: {
          id: branchId,
        },
      },
      shift: {
        connect: {
          id: shiftId,
        },
      },
    });
  }

  async bulkToggleScheduleActivation(platformId: number, toggleWorkScheduleDto: Omit<ToggleWorkScheduleDto, 'shiftId'>) {
    const {
      branchId, staffId, titleId, date, isActive,
    } = toggleWorkScheduleDto;

    const formattedDate = new Date(date);

    if (!staffId) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }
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

    // Check if branch exists
    const category = await this.categoriesRepository.checkCategoriesExistence([branchId], platformId);

    if (!category) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const { staffName: name, staffPhone: phone, staffAvatarUrl: avatarUrl } = staff;

    const shifts = await this.workShiftsRepository.getListWorkShifts(platformId, 0, 1000, [true]);

    const duplicateSchedules = await this.workSchedulesRepository.findDuplicateSchedules({
      platformId,
      branchId,
      staffId,
      date: formattedDate,
      shiftIds: shifts.map((shift) => shift.id),
    });
    const duplicateScheduleIds = duplicateSchedules.map((s) => s.id);

    // Process shifts concurrently and efficiently
    const scheduleOperations = shifts
      .filter((shift) => !duplicateScheduleIds.includes(shift.id))
      .map(async ({ id: shiftId }) =>
        this.workSchedulesRepository.upsert({
          where: {
            platformId_branchId_staffId_date_shiftId: {
              platformId,
              branchId,
              staffId,
              date: formattedDate,
              shiftId,
            },
          },
          update: {
            isActive,
            isBookable: isActive,
          },
          create: {
            date: formattedDate,
            isActive,
            isBookable: isActive,
            staffId,
            platformId,
            username: name,
            avatarUrl: avatarUrl ?? '',
            phone,
            categoryTitle: {
              connect: {
                id: titleId,
              },
            },
            categoryBranch: {
              connect: {
                id: branchId,
              },
            },
            shift: {
              connect: {
                id: shiftId,
              },
            },
          },
        }));

    // Wait for all schedule operations to complete
    await Promise.all(scheduleOperations);
  }

  async bulkToggleScheduleBookable(platformId: number, toggleWorkScheduleDto: Omit<ToggleWorkScheduleDto, 'shiftId'>) {
    const {
      branchId, staffId, date, isBookable,
    } = toggleWorkScheduleDto;

    const formattedDate = new Date(date);

    if (!staffId) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }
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

    // Check if branch exists
    const category = await this.categoriesRepository.checkCategoriesExistence([branchId], platformId);

    if (!category) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const shifts = await this.workShiftsRepository.getListWorkShifts(platformId, 0, 1000, [true]);

    const duplicateSchedules = await this.workSchedulesRepository.findDuplicateSchedules({
      platformId,
      branchId,
      staffId,
      date: formattedDate,
      shiftIds: shifts.map((shift) => shift.id),
    });
    const duplicateScheduleIds = duplicateSchedules.map((s) => s.id);

    // Process shifts concurrently and efficiently
    const scheduleOperations = shifts
      .filter((shift) => !duplicateScheduleIds.includes(shift.id))
      .map(async ({ id: shiftId }) => {
        const existingShift = await this.workSchedulesRepository.findOne({
          platformId,
          branchId,
          staffId,
          date: formattedDate,
          shiftId,
        });

        if (existingShift) {
          return this.workSchedulesRepository.update(existingShift.id, {
            isBookable,
          });
        }

        return null;
      });

    // Wait for all schedule operations to complete
    await Promise.all(scheduleOperations);
  }

  async getListSchedule(platformId: number, branchIds: number[], dateRange: DateRangeDto, filter: FilterWorkScheduleDto) {
    const schedules = await this.workSchedulesRepository.findAll({
      platformId,
      branchIds,
      ...dateRange,
      ...filter,
    });

    // format date and time
    this.formatDateAndTime(schedules);

    // group by staffId
    const groupedSchedules = this.groupByStaffId(schedules);

    return groupedSchedules;
    // return schedules
  }

  async getListOverlapScheduleByStaff(platformId: number, filter: FilterWorkScheduleOverlapByStaffDto) {
    const {
      date,
      branchId,
      productServiceId,
      staffIds,
    } = filter;

    await this.categoriesServices.checkValidCategories(platformId, [branchId], 'branch');

    await this.categoriesServices.checkValidCategories(platformId, [productServiceId], 'product_service');

    // Check staff appropriate with required titles

    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(platformId, productServiceId);

    if (!productServiceSetting) {
      return [];
    }

    const titleIdsByProductService = productServiceSetting.requiredTitleIds;

    const listShifts = await this.workShiftsRepository.getListWorkShifts(
      platformId,
      0,
      0,
      [true],
    );

    const result = listShifts.map((shift) => ({
      shiftId: shift.id,
      count: 0,
      total: 0,
      status: false,
    }));

    const availableShiftsByTitleIds = await this.workSchedulesRepository.findAvailableShiftsByTitleIds({
      platformId, branchId, date, titleIds: titleIdsByProductService,
    });

    if (availableShiftsByTitleIds?.length === 0) {
      return result;
    }

    // const shiftCapacityDetails = await this.workSchedulesRepository.getShiftCancelledAppointmentsAndMaxSlot({
    //   platformId, branchId, date, shiftId, titleIds: titleIdsByProductService,
    // });
    // if (Number(shiftCapacityDetails.totalAppointments) >= Number(shiftCapacityDetails.maxSlot)) {
    //   return [];
    // }

    if (staffIds?.length > 0) {
      const availableShiftsByStaffIds = await this.workSchedulesRepository.findAvailableShiftsByStaffIds({
        platformId, branchId, date, staffIds,
      });

      const shiftCount = availableShiftsByStaffIds.reduce((acc, shift) => {
        acc[shift.shiftId] = (acc[shift.shiftId] || 0) + 1;
        return acc;
      }, {});

      const overlapShiftIdsByStaffIds = Object.keys(shiftCount)
        .filter((key) => shiftCount[Number(key)] === staffIds.length)
        .map(Number);

      const availableShiftsByTitleIdsAndStaffIds = availableShiftsByTitleIds
        .filter((item) => overlapShiftIdsByStaffIds.includes(item.shiftId))
        .filter((item) => !availableShiftsByStaffIds.find((shift) => shift.shiftId === item.shiftId && shift.titleId === item.titleId))
        .concat(availableShiftsByStaffIds);

      const listValidShiftsWithParticipants = await this.calculateCountAndTotalInShifts(result, availableShiftsByTitleIdsAndStaffIds, titleIdsByProductService.length);

      return listValidShiftsWithParticipants;
    }

    const listValidShiftWithNoParticipants = await this.calculateCountAndTotalInShifts(result, availableShiftsByTitleIds, titleIdsByProductService.length);

    return listValidShiftWithNoParticipants;
  }

  async calculateCountAndTotalInShifts(
    preResult:
      {
        shiftId: number;
        count: number;
        total: number;
        status: boolean;
      }[],
    availableShifts:
      {
        shiftId: number,
        titleId: number,
        count: string | number | bigint,
        total: string | number | bigint,
      }[],
    titlesCount: number,
  ) {
    const result = preResult.map((shift) => {
      const includedTitles = new Set();
      const availableShift = availableShifts.filter((item) => item.shiftId === shift.shiftId);

      availableShift?.forEach((item) => {
        includedTitles.add(item.titleId);
      });

      if (includedTitles.size === titlesCount && availableShift?.length > 0) {
        const minTotal = Math.min(...availableShift.map((item) => Number(item.total)));

        const minDelta = Math.min(...availableShift.map((item) => Number(item.total) - Number(item.count)));

        return {
          shiftId: shift.shiftId,
          count: minTotal - minDelta,
          total: minTotal,
          status: minDelta !== 0,
        };
      }

      return {
        shiftId: shift.shiftId,
        count: shift.count,
        total: shift.total,
        status: shift.status,
      };
    });

    return result;
  }

  async calculateAvailableShiftsIfExistParticipants(
    preResult:
      {
        shiftId: number;
        count: number;
        total: number;
        status: boolean;
      }[],
    availableShifts:
      {
        shiftId: number
      }[],
  ) {
    const result = preResult.map((shift) => {
      const isExistParticipants = availableShifts.find((item) => item.shiftId === shift.shiftId);
      if (isExistParticipants) {
        shift.count = shift.total;
        shift.status = false;

        return {
          shiftId: shift.shiftId,
          count: shift.total,
          total: shift.total,
          status: false,
        };
      }
      return {
        ...shift,
      };
    });
    return result;
  }

  async getTemplateSchedule(platformId: number, filter: TemplateWorkSchedulesParamsDto) {
    const { branchId, titleId, staffIds } = filter;

    const filterUser = {
      categoryIds: [
        branchId,
        titleId,
      ],
      isActive: [true],
    };

    const titleQuery = await this.categoriesRepository.getCategoryById(titleId);

    const branchQuery = await this.categoriesRepository.getCategoryById(branchId);

    const { items: listUsers } = await this.usersService.getListUserNotPagination(filterUser, { search: '' }, platformId, staffIds);

    const listWorkShifts = await this.workShiftsRepository.getListWorkShifts(platformId, 0, 1000, [true]);

    const result = {
      title: titleQuery,
      branch: branchQuery,
      users: listUsers,
      workShifts: listWorkShifts,
    };

    return result;
  }

  async exportSchedule(platformId: number, dateRange: DateRangeDto, filter: FilterWorkScheduleDto) {
    const schedules = await this.workSchedulesRepository.findAll({
      platformId, ...dateRange, ...filter,
    });

    // format date and time
    this.formatDateAndTime(schedules);

    // group by staffId
    const groupedSchedules = this.groupByStaffId(schedules);

    const listWorkShifts = await this.workShiftsRepository.getListWorkShifts(platformId, 0, 1000, [true]);

    return {
      schedules: groupedSchedules,
      workShifts: listWorkShifts,
    };
  }

  formatDateAndTime(schedules: any) {
    schedules.forEach((schedule: any) => {
      schedule.date = schedule.date.toISOString().slice(0, 10);
      schedule.shift.start = schedule.shift.start.toISOString().slice(11, 19);
      schedule.shift.end = schedule.shift.end.toISOString().slice(11, 19);
    });
  }

  groupByStaffId(scheduleArray) {
    return scheduleArray.reduce((acc, obj) => {
      const shift = {
        ...obj.shift,
        isBookable: obj.isBookable,
        numberCustomers: obj.numberCustomers,
        branch: obj.categoryBranch,
        title: obj.categoryTitle,
      };

      const found = acc.find((item) => item.staff.id === obj.staffId);

      if (found) {
        const dateFound = found.workSchedule.find((item) => item.date === obj.date);
        if (dateFound) {
          dateFound.shift.push(shift);
        } else {
          found.workSchedule.push({
            date: obj.date,
            shift: [shift],
          });
        }
      } else {
        acc.push({
          staff: {
            id: obj.staffId,
            platformId: obj.platformId,
            name: obj.username,
            phone: obj.phone,
            avatarUrl: obj.avatarUrl,
            branch: obj.categoryBranch,
            title: obj.categoryTitle,
          },

          workSchedule: [{
            date: obj.date,
            shift: [shift],
          }],
        });
      }

      return acc;
    }, []);
  }

  async createMany(platformId: number, data: CreateWorkScheduleParams[]) {
    const successData = [];
    const errorData = [];
    const consolidatedSuccessData = []; // New array for consolidated success data

    // Group data by staff and date to process each staff's schedule for a day together
    const staffDateSchedules = data.reduce((acc, item) => {
      const key = `${item.staffId}_${item.date}`;
      if (!acc[key]) {
        acc[key] = {
          staffId: item.staffId,
          branchId: item.branchId,
          date: item.date,
          schedules: [],
          shouldDeactivateOthers: false // Default to false
        };
      }
      acc[key].schedules.push(item);
      // If any item in this group has shouldDeactivateOthers=true, set it for the whole group
      if (item.shouldDeactivateOthers) {
        acc[key].shouldDeactivateOthers = true;
      }
      return acc;
    }, {});

    // Process each staff's schedule for a day
    for await (const key of Object.keys(staffDateSchedules)) {
      const {
        staffId, branchId, date, schedules, shouldDeactivateOthers
      } = staffDateSchedules[key];
      try {
        // Check staff existence
        const findStaffByIdRequest = new FindStaffByIdRequest({
          platformId,
          staffIds: [staffId],
        });
        const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
        const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
        const staff = result.staffs?.[0];

        if (!staff) {
          throw new BaseException(Errors.USER.USER_NOT_FOUND);
        }

        const { staffName: name, staffPhone: phone, staffAvatarUrl: avatarUrl } = staff;

        // Check branch existence
        const category = await this.categoriesRepository.checkCategoriesExistence([Number(branchId)], platformId);
        if (!category) {
          throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
        }

        const titleId = schedules[0].titleId ?? staff.staffTitleId;
        if (!titleId) {
          throw new BaseException(Errors.WORK_SCHEDULE.STAFF_TITLE_NOT_FOUND);
        }

        const formattedDate = new Date(moment(date).tz(TIMEZONE_VN).format('YYYY-MM-DD'));

        // Get all shifts for the day
        let allShifts = [];
        if (shouldDeactivateOthers) {
          allShifts = await this.workShiftsRepository.getListWorkShifts(platformId, 0, 1000, [true]);
        }

        // Process each schedule in the input
        const processedShiftIds = new Set();
        for (const item of schedules) {
          try {
            const { startTime, endTime } = item;

            // Validate time format
            if (!isValidTimeFormat(startTime) || !isValidTimeFormat(endTime)) {
              throw new BaseException(Errors.WORK_SCHEDULE.INVALID_TIME_FORMAT);
            }

            const newEndTime = moment(endTime, ['HH:mm', 'HH:mm:ss']).add(1, 'minutes').format('HH:mm:ss');

            // Find shifts that match the time range
            const matchingShifts = await this.prisma.scheduleServiceShift.findMany({
              where: {
                platformId,
                AND: [
                  {
                    start: {
                      gte: new Date(`1970-01-01T${startTime}Z`).toISOString(),
                    },
                  },
                  {
                    end: {
                      lte: new Date(`1970-01-01T${newEndTime}Z`).toISOString(),
                    },
                  },
                ],
              },
              orderBy: [{
                start: 'asc',
              }],
            });

            if (!matchingShifts.length) {
              throw new BaseException(Errors.WORK_SHIFT.WORK_SHIFT_NOT_FOUND);
            }

            // Track processed shifts
            matchingShifts.forEach(shift => processedShiftIds.add(shift.id));

            // Create/Update matching shifts
            const createdWorkSchedules = await Promise.all(
              matchingShifts.map(({ id: shiftId }) =>
                this.workSchedulesRepository.upsert({
                  where: {
                    platformId_branchId_staffId_date_shiftId: {
                      platformId,
                      branchId: Number(branchId),
                      staffId: Number(staffId),
                      date: formattedDate,
                      shiftId,
                    },
                  },
                  update: {
                    isActive: Boolean(item.isActive),
                    isBookable: Boolean(item.isBookable),
                  },
                  create: {
                    date: formattedDate,
                    isActive: Boolean(item.isActive),
                    isBookable: Boolean(item.isBookable),
                    staffId: Number(staffId),
                    platformId,
                    username: name,
                    avatarUrl: avatarUrl ?? null,
                    phone,
                    categoryTitle: {
                      connect: {
                        id: Number(titleId),
                      },
                    },
                    categoryBranch: {
                      connect: {
                        id: Number(branchId),
                      },
                    },
                    shift: {
                      connect: {
                        id: shiftId,
                      },
                    },
                  },
                  include: {
                    categoryBranch: true,
                    categoryTitle: true,
                    shift: true,
                  },
                }))
            );

            // Store success data
            successData.push(...createdWorkSchedules.map((schedule) => ({ ...schedule, startTime, endTime })));

            // Add consolidated entry
            const existingConsolidated = consolidatedSuccessData.find((entry) =>
              entry.staffId === Number(staffId) &&
              entry.branchId === Number(branchId) &&
              entry.date.toISOString() === formattedDate.toISOString() &&
              entry.startTime === startTime &&
              entry.endTime === endTime);

            if (!existingConsolidated && createdWorkSchedules.length > 0) {
              const firstSchedule = createdWorkSchedules[0];
              consolidatedSuccessData.push({
                ...firstSchedule,
                startTime,
                endTime,
                shiftsCovered: matchingShifts.map((shift) => shift.id),
                totalShifts: matchingShifts.length
              });
            }
          } catch (error) {
            errorData.push({
              ...item,
              errorMessage: error?.response?.message,
            });
          }
        }

        // Only deactivate other shifts if shouldDeactivateOthers is true
        if (shouldDeactivateOthers) {
          // Deactivate shifts that weren't included in the input
          const shiftsToDeactivate = allShifts.filter((shift) => !processedShiftIds.has(shift.id));

          await Promise.all(
            shiftsToDeactivate.map(({ id: shiftId }) =>
              this.workSchedulesRepository.updateMany({
                where: {
                  platformId,
                  branchId: Number(branchId),
                  staffId: Number(staffId),
                  date: formattedDate,
                  shiftId,
                },
                data: {
                  isActive: false,
                  isBookable: false,
                },
              }))
          );
        }
      } catch (error) {
        // If there's an error with staff/branch validation, add error for all schedules of this staff-date
        schedules.forEach((item) => {
          errorData.push({
            ...item,
            errorMessage: error?.response?.message,
          });
        });
      }
    }

    // Return consolidated success data instead of all individual schedules
    return { successData: consolidatedSuccessData.length > 0 ? consolidatedSuccessData : successData, errorData };
  }
}
