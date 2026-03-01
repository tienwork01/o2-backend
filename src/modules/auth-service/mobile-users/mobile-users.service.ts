import {
  Errors, MOBILE_RECENT_USERS_SIZE, MOBILE_USERS_TITLE_NAME, TITLES,
} from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import {
  GetListVisitsByCustomerIdSearchStaffNameRequest,
  GetListVisitsByCustomerIdSearchStaffNameResponse,
} from '@n-protos/gen/src/protos/clinic-services_pb';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { CategoryType } from '@prisma/client';
import { firstValueFrom } from 'rxjs';
import { CategoriesRepository } from '../categories/categories.repository';
import { FilterMobileUserParams, FilterMobileUsersDto } from './dto/filter-mobile-users.dto';
import { MobileUsersRepository } from './mobile-users.repository';

@Injectable()
export class MobileUsersService implements OnModuleInit {
  private clinicClient;

  constructor(
    private readonly mobileUsersRepository: MobileUsersRepository,
    private readonly categoriesRepository: CategoriesRepository,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
  }

  public async getListNurses(creatorUser: GetUserDto, filter: FilterMobileUsersDto) {
    const {
      search,
      page,
      pageSize,
      branchId,
    } = filter;

    const { platformId, id: customerId } = creatorUser;

    const titleIds = await this.getTitleIdsFromTitleName(platformId, MOBILE_USERS_TITLE_NAME.NURSE);

    const listLastExaminationDate = await this.getListVisitsByCustomerId(platformId, customerId, {
      titleIds,
      search,
      titleName: MOBILE_USERS_TITLE_NAME.NURSE,
      branchId,
    });

    const listUsers = await this.mobileUsersRepository.findAll(platformId, {
      titleIds,
      search,
      page,
      pageSize,
      exceptIds: listLastExaminationDate.map((item) => item.staffId),
    });

    const result = this.processStaffsWithLastExaminationDate(listUsers.map((item) => ({
      staffId: item.id,
      staffName: item.name,
    })), listLastExaminationDate, { onlyRecentUsers: !filter.search, pageSize: filter.pageSize });

    return result;
  }

  public async getListDoctors(creatorUser: GetUserDto, filter: FilterMobileUsersDto) {
    const {
      search,
      page,
      pageSize,
      branchId,
    } = filter;

    const { platformId, id: customerId } = creatorUser;

    const titleIds = await this.getTitleIdsFromTitleName(platformId, MOBILE_USERS_TITLE_NAME.DOCTOR);

    const listLastExaminationDate = await this.getListVisitsByCustomerId(platformId, customerId, {
      titleIds,
      search,
      titleName: MOBILE_USERS_TITLE_NAME.DOCTOR,
      branchId,
    });

    const listUsers = await this.mobileUsersRepository.findAll(platformId, {
      titleIds,
      search,
      page,
      pageSize,
      exceptIds: listLastExaminationDate.map((item) => item.staffId),
    });

    const result = this.processStaffsWithLastExaminationDate(listUsers.map((item) => ({
      staffId: item.id,
      staffName: item.name,
    })), listLastExaminationDate, { onlyRecentUsers: !filter.search, pageSize: filter.pageSize });

    return result;
  }

  private processStaffsWithLastExaminationDate(
    staffs: {
      staffId: number;
      staffName: string;
    }[],
    listLastExaminationDate: {
      staffId: number;
      staffName: string;
      date: string;
    }[],
    options: {
      onlyRecentUsers: boolean;
      pageSize: number;
    },
  ) {
    const { onlyRecentUsers, pageSize } = options;

    switch (onlyRecentUsers) {
      case true: {
        return listLastExaminationDate.slice(0, MOBILE_RECENT_USERS_SIZE)?.map((item) => ({
          id: item.staffId,
          name: item.staffName,
          date: item.date ? new Date(item.date).toISOString() : null,
        }));
      }

      case false: {
        const listRecentStaffs = staffs?.slice(0, pageSize - (listLastExaminationDate?.length || 0))?.map((item) => ({
          ...item,
          date: null,
        }));

        return [...(listLastExaminationDate || []), ...(listRecentStaffs || [])]
          ?.map((item) => ({
            id: item.staffId,
            name: item.staffName,
            date: item.date ? new Date(item.date).toISOString() : null,
          }))?.slice(0, pageSize);
      }
      default: {
        throw new BaseException(Errors.MOBILE_USERS.INVALID_TITLE_NAME);
      }
    }
  }

  private async getListVisitsByCustomerId(platformId: number, customerId: number, filter: FilterMobileUserParams) {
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

  public async getListActiveStaffIdsByIds(platformId: number, staffIds: number[]) {
    return this.mobileUsersRepository.findActiveStaffsByIds(platformId, staffIds);
  }
}
