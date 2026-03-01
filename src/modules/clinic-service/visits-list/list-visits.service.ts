import { Errors, TITLES } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import {
  GetStaffAssignmentsByCustomerIdRequest, GetStaffAssignmentsByCustomerIdResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { GetListOrdersByVisitIdRequest, GetListOrdersByVisitIdResponse } from '@n-protos/gen/src/protos/order-services_pb';
import { makePaginationResponse } from '@n-utils';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { VisitMovementRepository } from '../visit-movements/visit-movement.repository';
import { VisitEventPayload } from './dto/event.dto';
import {
  EMPTY_OPTION_NUMBER, EMPTY_OPTION_STRING, FilterListVisitsDto, VisitServiceType,
} from './dto/filter-list-visits.dto';
import { FilterVisitsRepository, ListVisitsRepository, type QueryFilterParams } from './list-visits.repository';

@Injectable()
export class ListVisitsService implements OnModuleInit {
  private orderGrpcClient;

  private customerGrpcClient;

  constructor(
    private readonly listVisitsRepository: ListVisitsRepository,
    private readonly visitMovementRepository: VisitMovementRepository,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
  ) { }

  async onModuleInit() {
    this.orderGrpcClient = this.orderGrpc.getService('OrderServices');
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
  }

  async getStaffAssignmentByCustomerId(platformId: number, customerId: number) {
    const getStaffAssignmentsBody = new GetStaffAssignmentsByCustomerIdRequest({
      platformId,
      customerId,
    });

    const getStaffAssignments = this.customerGrpcClient.getStaffAssignmentsByCustomerId(getStaffAssignmentsBody);
    const { staffAssignments } = new GetStaffAssignmentsByCustomerIdResponse(
      await firstValueFrom(getStaffAssignments),
    );

    return staffAssignments;
  }

  async filterWithDoctorAuthority(creatorUser: GetUserDto, filter: FilterListVisitsDto) {
    const {
      platformId,
      id: creatorUserId,
      titleIds,
    } = creatorUser;

    const staffTitles = await this.listVisitsRepository.findStaffTitles(platformId);

    const doctorTitleIds = staffTitles?.filter((title) => title.name === TITLES.DOCTOR || title.name === TITLES.DOCTOR_CHIEF)?.map((title) => title.id);

    if (doctorTitleIds?.includes(titleIds?.[0] ?? 0)) {
      return {
        ...filter,
        doctorIds: [creatorUserId],
      };
    }

    return filter;
  }

  customFilter(filter: FilterListVisitsDto) {
    const {
      page,
      pageSize,
      search,
      branchIds,
      serviceTypes,
      clinicalProgresses,
      clinicalStages,
      arrivalDateFrom,
      arrivalDateTo,
      minArrivalTime,
      maxArrivalTime,
      cashierStaffIds,
      staffAssignmentIds,
      servedPharmacistStaffIds,
      doctorIds,
      nurseIds,
      sortBy,
      sortDirection,
    } = filter;

    // HANDLE SERVICE TYPES
    let hasDoctor = false;
    let hasNurse = false;
    let hasDoctorAndNurse = false;
    let includedEmptyInServiceType = false;

    if (serviceTypes?.includes(VisitServiceType.DOCTOR_NURSE)) {
      hasDoctorAndNurse = true;
    }
    if (serviceTypes?.includes(VisitServiceType.DOCTOR)) {
      hasDoctor = true;
    }
    if (serviceTypes?.includes(VisitServiceType.NURSE)) {
      hasNurse = true;
    }
    if (serviceTypes?.includes(VisitServiceType.NONE)) {
      includedEmptyInServiceType = true;
    }

    // HANDLE CLINICAL PROGRESS
    let includedNoneClinicalProgress = false;
    let customClinicalProgresses = clinicalProgresses;
    if (clinicalProgresses?.includes(EMPTY_OPTION_STRING)) {
      includedNoneClinicalProgress = true;
      customClinicalProgresses = clinicalProgresses.filter((progress) => progress !== EMPTY_OPTION_STRING);
    }

    // HANDLE CLINICAL STAGE
    let includedNoneClinicalStage = false;
    let customClinicalStages = clinicalStages;
    if (clinicalStages?.includes(EMPTY_OPTION_STRING)) {
      includedNoneClinicalStage = true;
      customClinicalStages = clinicalStages.filter((stage) => stage !== EMPTY_OPTION_STRING);
    }

    // HANDLE DOCTOR
    let includedEmptyInDoctor = false;
    let customDoctorIds = doctorIds;
    if (doctorIds?.includes(EMPTY_OPTION_NUMBER)) {
      includedEmptyInDoctor = true;
      customDoctorIds = doctorIds.filter((id) => id !== EMPTY_OPTION_NUMBER);
    }

    // HANDLE NURSE
    let includedEmptyInNurse = false;
    let customNurseIds = nurseIds;
    if (nurseIds?.includes(EMPTY_OPTION_NUMBER)) {
      includedEmptyInNurse = true;
      customNurseIds = nurseIds.filter((id) => id !== EMPTY_OPTION_NUMBER);
    }

    // HANDLE STAFF ASSIGNMENT
    let includedEmptyStaffAssignment = false;
    let customStaffAssignmentIds = staffAssignmentIds;
    if (staffAssignmentIds?.includes(EMPTY_OPTION_NUMBER)) {
      includedEmptyStaffAssignment = true;
      customStaffAssignmentIds = staffAssignmentIds.filter((id) => id !== EMPTY_OPTION_NUMBER);
    }

    // HANDLE CASHIER
    let includedEmptyCashier = false;
    let customCashierStaffIds = cashierStaffIds;
    if (cashierStaffIds?.includes(EMPTY_OPTION_NUMBER)) {
      includedEmptyCashier = true;
      customCashierStaffIds = cashierStaffIds.filter((id) => id !== EMPTY_OPTION_NUMBER);
    }

    // HANDLE SERVED PHARMACIST STAFF
    let includedEmptyServedPharmacistStaff = false;
    let customServedPharmacistStaffIds = servedPharmacistStaffIds;
    if (servedPharmacistStaffIds?.includes(EMPTY_OPTION_NUMBER)) {
      includedEmptyServedPharmacistStaff = true;
      customServedPharmacistStaffIds = servedPharmacistStaffIds.filter((id) => id !== EMPTY_OPTION_NUMBER);
    }

    const customFilter: FilterVisitsRepository = {
      limit: pageSize,
      offset: (page - 1) * pageSize,
      search,
      sortBy,
      sortDirection,
      branchIds,
      arrivalCondition: {
        dateFrom: arrivalDateFrom,
        dateTo: arrivalDateTo,
        minTime: minArrivalTime,
        maxTime: maxArrivalTime,
      },
      serviceTypeCondition: {
        hasDoctor,
        hasNurse,
        hasDoctorAndNurse,
        includedEmpty: includedEmptyInServiceType,
      },
      doctorCondition: {
        includedEmpty: includedEmptyInDoctor,
        doctorIds: customDoctorIds,
      },
      nurseCondition: {
        includedEmpty: includedEmptyInNurse,
        nurseIds: customNurseIds,
      },
      clinicalProgressCondition: {
        includedEmpty: includedNoneClinicalProgress,
        clinicalProgresses: customClinicalProgresses,
      },
      clinicalStageCondition: {
        includedEmpty: includedNoneClinicalStage,
        clinicalStages: customClinicalStages,
      },
      cashierCondition: {
        includedEmpty: includedEmptyCashier,
        cashierStaffIds: customCashierStaffIds,
      },
      staffAssignmentCondition: {
        includedEmpty: includedEmptyStaffAssignment,
        staffAssignmentIds: customStaffAssignmentIds,
      },
      servedPharmacistStaffCondition: {
        includedEmpty: includedEmptyServedPharmacistStaff,
        servedPharmacistStaffIds: customServedPharmacistStaffIds,
      },
    };

    return customFilter;
  }

  async getListVisits(creatorUser: GetUserDto, filter: FilterListVisitsDto) {
    const filterWithDoctorAuthority = await this.filterWithDoctorAuthority(creatorUser, filter);

    const customFilter = this.customFilter(filterWithDoctorAuthority);

    const data = await this.listVisitsRepository.findVisits(customFilter);
    const count = await this.listVisitsRepository.countVisits(customFilter);

    // Get servedStaff information from visit movements
    const visitIds = data.map((visit: { id: number }) => visit.id);
    const visitMovements = visitIds.length > 0
      ? await this.visitMovementRepository.getListVisitMovementsByVisitIds(creatorUser.platformId, visitIds)
      : [];

    // Group visit movements by visitId and format servedStaff
    const visitMovementsByVisitId = visitMovements.reduce((acc, movement) => {
      const visitId = movement.visitId;
      if (!acc[visitId]) {
        acc[visitId] = new Map();
      }
      if (movement.servedStaffId && !acc[visitId].has(movement.servedStaffId)) {
        acc[visitId].set(movement.servedStaffId, {
          id: movement.servedStaffId,
          name: movement.servedStaffName || null,
          phone: movement.servedStaffPhone || null,
          titleId: movement.servedStaffTitleId || null,
          title: movement.servedStaffTitle || null,
          avatarUrl: movement.servedStaffUrl || null,
        });
      }
      return acc;
    }, {} as Record<number, Map<number, {
      id: number;
      name: string | null;
      phone: string | null;
      titleId: number | null;
      title: string | null;
      avatarUrl: string | null;
    }>>);

    const visitMovementsByVisitIdArray = Object.keys(visitMovementsByVisitId).reduce((acc, visitIdStr) => {
      const visitId = Number(visitIdStr);
      acc[visitId] = Array.from(visitMovementsByVisitId[visitId].values());
      return acc;
    }, {} as Record<number, Array<{
      id: number;
      name: string | null;
      phone: string | null;
      titleId: number | null;
      title: string | null;
      avatarUrl: string | null;
    }>>);

    const dataWithServedStaff = data.map((visit: { id: number }) => ({
      ...visit,
      servedPharmacistStaff: visitMovementsByVisitIdArray[visit.id] || [],
    }));

    return makePaginationResponse(dataWithServedStaff, filter.page, filter.pageSize, count);
  }

  async exportVisits(filter: QueryFilterParams, limit: number, offset: number, platformId: number) {
    const data = await this.listVisitsRepository.exportVisits(filter, limit, offset);

    // Get servedPharmacistStaff information from visit movements
    const visitIds = data.map((visit: { id: number }) => visit.id);
    const visitMovements = visitIds.length > 0
      ? await this.visitMovementRepository.getListVisitMovementsByVisitIds(platformId, visitIds)
      : [];

    // Group visit movements by visitId and format servedPharmacistStaff
    const visitMovementsByVisitId = visitMovements.reduce((acc, movement) => {
      const visitId = movement.visitId;
      if (!acc[visitId]) {
        acc[visitId] = new Map();
      }
      if (movement.servedStaffId && !acc[visitId].has(movement.servedStaffId)) {
        acc[visitId].set(movement.servedStaffId, {
          id: movement.servedStaffId,
          name: movement.servedStaffName || null,
          phone: movement.servedStaffPhone || null,
          titleId: movement.servedStaffTitleId || null,
          title: movement.servedStaffTitle || null,
          avatarUrl: movement.servedStaffUrl || null,
        });
      }
      return acc;
    }, {} as Record<number, Map<number, {
      id: number;
      name: string | null;
      phone: string | null;
      titleId: number | null;
      title: string | null;
      avatarUrl: string | null;
    }>>);

    const visitMovementsByVisitIdArray = Object.keys(visitMovementsByVisitId).reduce((acc, visitIdStr) => {
      const visitId = Number(visitIdStr);
      acc[visitId] = Array.from(visitMovementsByVisitId[visitId].values());
      return acc;
    }, {} as Record<number, Array<{
      id: number;
      name: string | null;
      phone: string | null;
      titleId: number | null;
      title: string | null;
      avatarUrl: string | null;
    }>>);

    const result = data.map((visit: {
      id: number;
      createdAt: string;
      customerId: string;
      customerName: string;
      prescriptionItems: string[];
      branch: { name: string };
      visitCount: number;
      clinicalProgresses: string[];
      clinicalStages: string[];
      doctorName: string;
      nurses: {
        name: string;
      }[];
      cashierName: string;
      staffAssignments: {
        name: string;
      }[];
    }) => {
      const servedPharmacistStaff = visitMovementsByVisitIdArray[visit.id] || [];
      return {
        'Ngày đến': moment.tz(visit.createdAt, TIMEZONE_VN).format('DD/MM/yyyy'),
        'Giờ đến': moment.tz(visit.createdAt, TIMEZONE_VN).format('HH:mm DD/MM/yyyy')?.split(' ')[0],
        'ID khách hàng': visit?.customerId,
        'Tên khách hàng': visit?.customerName,
        'Tên thuốc': visit?.prescriptionItems?.join(', ') || '-',
        'Chi nhánh': visit?.branch?.name || '-',
        'Số lượt đến': visit?.visitCount || '-',
        'Tiến triển': visit?.clinicalProgresses?.join(', ') || '-',
        'Giai đoạn': visit?.clinicalStages?.join(', ') || '-',
        'Bác sĩ': visit?.doctorName || '-',
        'Điều dưỡng': visit?.nurses?.map((nurse) => nurse.name).join(', ') || '-',
        'Nhân viên thanh toán': visit?.cashierName || '-',
        'Nhân viên phụ trách': visit?.staffAssignments?.map((staff) => staff.name).join(', ') || '-',
        'Dược sĩ tư vấn': servedPharmacistStaff.map((pharmacist) => pharmacist.name).filter(Boolean).join(', ') || '-',
      };
    });
    console.log(result);
    return result;
  }

  async getVisitById(creatorUser: GetUserDto, visitId: number) {
    const { platformId } = creatorUser;

    const existingVisit = await this.listVisitsRepository.findVisitById(platformId, visitId);

    if (!existingVisit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    const getListOrdersByVisitIdRequest = await this.orderGrpcClient.getListOrdersByVisitId(new GetListOrdersByVisitIdRequest(
      {
        platformId,
        visitId,
      },
    ));

    const ordersByVisitIdResponse = new GetListOrdersByVisitIdResponse(await firstValueFrom(getListOrdersByVisitIdRequest));

    const orders = ordersByVisitIdResponse.orders.map((order) => ({
      id: order.id,
      orderType: order.orderType,
      code: order.code,
      referenceCode: order.referenceCode,
      cashierId: order.cashierId,
      cashierName: order.cashierName,
      creatorId: order.creatorId,
      creatorName: order.creatorName,
      createdAt: order.createdAt,
      status: order.status,
    }))?.filter((order) => !['CANCELED', 'NEW'].includes(order.status));

    const [prescriptionHistories, visitMovementHistories] = await Promise.all([
      this.listVisitsRepository.findPrescriptionHistoriesByVisitId(platformId, visitId),
      this.listVisitsRepository.findVisitMovementHistoriesByVisitId(platformId, visitId),
    ]);

    return {
      orders,
      prescriptionHistories,
      visitMovementHistories,
    };
  }

  async createOrUpdate(data: VisitEventPayload['data']) {
    return this.listVisitsRepository.createOrUpdate(data);
  }
}
