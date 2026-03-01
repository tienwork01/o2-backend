import { COMMON_CONSTANT, Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { FindVisitCountByCustomerIdsRequest, FindVisitCountByCustomerIdsResponse } from '@n-protos/gen/src/protos/clinic-services_pb';
import { GetLastNotificationChannelsByAppointmentIdsRequest, GetLastNotificationChannelsByAppointmentIdsResponse } from '@n-protos/gen/src/protos/notification-services_pb';
import {
  GetStaffAssignmentsRequest, GetStaffAssignmentsResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { makePaginationResponse } from '@n-utils';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { SettingsRepository } from '../settings/settings.repository';
import { SlotSettingsRepository } from '../slot-settings/slot-settings.repository';
import { AppointmentsRepository } from './appointments.repository';
import { FilterAppointmentDto, FilterAppointmentGroupByDateAndShiftIdDto } from './dto/filter-appointment.dto';

@Injectable()
export class ListAppointmentsService implements OnModuleInit {
  private customerGrpcClient;

  private clinicClient;

  private notificationClient;

  constructor(
    private readonly appointmentsRepository: AppointmentsRepository,
    private readonly settingsRepository: SettingsRepository,
    private readonly slotSettingsRepository: SlotSettingsRepository,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('NOTIFICATION_GRPC_SERVICE') private readonly notificationGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
    this.notificationClient = this.notificationGrpc.getService('NotificationServices');
  }

  async getListAppointments(platformId: number, filter: FilterAppointmentDto) {
    const settings = await this.settingsRepository.findAll(platformId);
    const appointmentSettingTitles = settings.map((setting) => setting.titleId);

    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE } = filter;

    const [total, data] = await Promise.all([
      this.appointmentsRepository.count(platformId, filter),
      this.appointmentsRepository.findAll(platformId, appointmentSettingTitles, filter),
    ]);

    const appointmentIds = [...new Set(data.map((one) => one.id))];

    if (appointmentIds.length === 0) {
      return makePaginationResponse(data, page, pageSize, total);
    }

    const getLastNotificationChannelsByAppointmentIdsBody = new GetLastNotificationChannelsByAppointmentIdsRequest({
      platformId,
      appointmentIds,
    });

    const getLastNotificationChannelsByAppointmentIds = this.notificationClient.getLastNotificationChannelsByAppointmentIds(getLastNotificationChannelsByAppointmentIdsBody);

    const { notifications } = new GetLastNotificationChannelsByAppointmentIdsResponse(
      await firstValueFrom(getLastNotificationChannelsByAppointmentIds),
    );

    return makePaginationResponse(data.map((one) => ({
      ...one,
      notificationChannel: notifications.find((notification) => notification.appointmentId === one.id)?.channel,
    })), page, pageSize, total);
  }

  async getListAppointmentsGroupByDateAndShiftId(creatorUser: GetUserDto, filter: FilterAppointmentGroupByDateAndShiftIdDto) {
    const { platformId } = creatorUser;

    if (!filter.date) {
      throw new BaseException(Errors.APPOINTMENT.INVALID_DATE);
    }

    const settings = await this.settingsRepository.findAll(platformId);
    const appointmentSettingTitles = settings.map((setting) => setting.titleId);

    const { customerId } = filter;

    const filterCustomerIds = customerId ? [customerId] : undefined;

    const [total, data] = await Promise.all([
      this.appointmentsRepository.countGroupByDateAndShiftId(platformId, filter, filterCustomerIds),
      this.appointmentsRepository.findAllGroupByDateAndShiftId(platformId, appointmentSettingTitles, filter, filterCustomerIds),
    ]);

    const appointmentIds = [...new Set(data.flatMap((one) => one.data?.map((item) => item.id) || [one.id]))];

    if (appointmentIds.length === 0) return { total, data };

    const getLastNotificationChannelsByAppointmentIdsBody = new GetLastNotificationChannelsByAppointmentIdsRequest({
      platformId,
      appointmentIds,
    });

    const getLastNotificationChannelsByAppointmentIds = this.notificationClient.getLastNotificationChannelsByAppointmentIds(getLastNotificationChannelsByAppointmentIdsBody);

    const { notifications } = new GetLastNotificationChannelsByAppointmentIdsResponse(
      await firstValueFrom(getLastNotificationChannelsByAppointmentIds),
    );

    return {
      total,
      data: data.map((one) => ({
        ...one,
        data: one.data?.map((item) => ({
          ...item,
          notificationChannel: notifications.find((notification) => notification.appointmentId === item.id)?.channel,
        })),
      })),
    };
  }

  async exportListAppointments(platformId: number, filter: FilterAppointmentDto) {
    const settings = await this.settingsRepository.findAll(platformId);
    const appointmentSettingTitles = settings.map((setting) => setting.titleId);

    delete filter.page;
    delete filter.pageSize;

    const appointments = await this.appointmentsRepository.findAll(platformId, appointmentSettingTitles, filter);

    const findVisitCountByCustomerIdsBody = new FindVisitCountByCustomerIdsRequest({
      platformId,
      customerIds: appointments.map((one) => one.customerId),
    });

    const findMostRecentCheckup = this.clinicClient.findVisitCountByCustomerIds(findVisitCountByCustomerIdsBody);

    const { result } = new FindVisitCountByCustomerIdsResponse(
      await firstValueFrom(findMostRecentCheckup),
    );

    const data = appointments.map((appointment) => ({
      ...appointment,
      visitCount: result.find((one) => one.customerId === appointment.customerId)?.count,
    }));

    return data;
  }

  async getSummaryCard(platformId: number, filter: FilterAppointmentDto) {
    const [
      statusSummary,
      branchSummary,
      productServiceSummary,
    ] = await Promise.all([
      this.appointmentsRepository.aggregationStatus(platformId, filter),
      this.appointmentsRepository.aggregationBranch(platformId, filter),
      this.appointmentsRepository.aggregationProductService(platformId, filter),
    ]);
    return {
      statusSummary,
      branchSummary,
      productServiceSummary,
    };
  }

  async getSummaryCardByMe(creatorUser: GetUserDto, filter: FilterAppointmentGroupByDateAndShiftIdDto) {
    const { platformId, id: staffId } = creatorUser;

    if (!filter.date) {
      throw new BaseException(Errors.APPOINTMENT.INVALID_DATE);
    }

    const filterCustomerIds = await this.getListCustomerIdsByStaffAssignmentIdThroughGrpc(platformId, staffId);

    const [
      statusSummary,
      branchSummary,
      productServiceSummary,
    ] = await Promise.all([
      this.appointmentsRepository.aggregationStatusByMe(platformId, filter, filterCustomerIds),
      this.appointmentsRepository.aggregationBranchByMe(platformId, filter, filterCustomerIds),
      this.appointmentsRepository.aggregationProductServiceByMe(platformId, filter, filterCustomerIds),
    ]);
    return {
      statusSummary,
      branchSummary,
      productServiceSummary,
    };
  }

  async getListCustomerIdsByStaffAssignmentIdThroughGrpc(platformId: number, staffId: number) {
    const getStaffAssignmentsBody = new GetStaffAssignmentsRequest({
      platformId,
      staffIds: [staffId],
    });

    const getStaffAssignments = this.customerGrpcClient.getStaffAssignments(getStaffAssignmentsBody);
    const { staffAssignments } = new GetStaffAssignmentsResponse(
      await firstValueFrom(getStaffAssignments),
    );

    const result = staffAssignments.map((one) => one.customerId) ?? [];

    return result;
  }
}
