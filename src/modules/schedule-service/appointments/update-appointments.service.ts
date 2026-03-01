import { AppointmentStatusNames, Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { CancelCustomerUpcomingAppointmentRequest, UpdateCustomerUpcomingAppointmentRequest } from '@n-protos/gen/src/protos/customer-services_pb';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { AppointmentsService } from './appointments.service';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';
import { SettingsRepository } from '../settings/settings.repository';
import { StatusRepository } from '../status/status.repository';
import { WorkShiftsService } from '../work-shifts/work-shifts.service';
import { AppointmentsRepository } from './appointments.repository';
import { AvailableShiftsForAppointmentsService } from './available-shifts-for-appointments/available-shifts-for-appointments.service';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

@Injectable()
export class UpdateAppointmentsService {
  private customerGrpcClient;

  constructor(
    private readonly appointmentsRepository: AppointmentsRepository,
    private readonly settingsRepository: SettingsRepository,
    private readonly workShiftServices: WorkShiftsService,
    private readonly productServiceSettingsRepository: ProductServiceSettingsRepository,
    private readonly statusRepository: StatusRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly availableShiftsForAppointmentsService: AvailableShiftsForAppointmentsService,
    private readonly appointmentsService: AppointmentsService,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
  }

  async updateAppointment(id: number, creatorUser: GetUserDto, data: UpdateAppointmentDto) {
    const {
      platformId,
    } = creatorUser;

    const {
      customerId,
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

    const productServiceSetting = await this.productServiceSettingsRepository.findByProductServiceId(creatorUser.platformId, data.productServiceId);

    const titleIdsByProductService = productServiceSetting.requiredTitleIds;

    const scheduleSettings = await this.settingsRepository.findActiveByTitleIds(creatorUser.platformId, titleIdsByProductService);

    let titleWithMaxShiftsCount;
    if (participants?.length > 1) {
      // Lấy max shiftsCount của các participant tham gia
      const participantTitleIds = participants.map((p) => p.titleId);
      const participantSettings = scheduleSettings.filter((setting) => participantTitleIds.includes(setting.titleId));
      titleWithMaxShiftsCount = participantSettings.reduce((acc, curr) => {
        if (!acc) return curr;
        return acc.shiftsCount > curr.shiftsCount ? acc : curr;
      });
    } else if (participants?.length === 1) {
      // Lấy shiftsCount của chính participant đó
      titleWithMaxShiftsCount = scheduleSettings.find((setting) => setting.titleId === participants[0].titleId);
    } else {
      // Nếu không có participant
      titleWithMaxShiftsCount = 1;
    }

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
      const currentShift = data.shiftId + i;
      const activeWorkShift = activeWorkShifts.find((shift) => shift.id === currentShift);
      if (!activeWorkShift) break;

      subShifts.push(activeWorkShift.id);
    }

    if (
      branchId !== findAppointmentById.branchId
      || date.toDateString() !== findAppointmentById.date.toDateString()
      || shiftId !== findAppointmentById.shiftId
      || productServiceId !== findAppointmentById.productServiceId
    ) {
      const isAppointmentExisted = await this.appointmentsRepository.findParentAppointment({
        platformId,
        customerId,
        date,
        shiftId,
      });

      // Hotfix for appointment existed
      if (isAppointmentExisted && isAppointmentExisted.statusId !== 3 && isAppointmentExisted.id !== id) {
        throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_EXISTED);
      }

      if (participants?.length > 0) {
        const listAvailableShiftsWithScheduledStaffs = await this.availableShiftsForAppointmentsService.getListAvailableShiftsForAppointments(
          creatorUser.platformId,
          {
            branchId,
            productServiceId,
            date,
            staffIds: participants.map((item) => item.staffId),
            oldId: findAppointmentById.id,
          },
        );

        const isAvailableShifts = listAvailableShiftsWithScheduledStaffs
          .filter((shift) => shift.isAvailableWithoutSlotSettings
            && shiftId === shift.id);

        if (isAvailableShifts.length === 0) {
          throw new BaseException(Errors.APPOINTMENT.PARTICIPANT_NOT_AVAILABLE);
        }
      }
    }

    const childAppointments = await this.appointmentsRepository.findAppointmentsByParentId(platformId, id);

    const visitType = await this.appointmentsService.checkVisitType(
      platformId,
      customerId ?? findAppointmentById.customerId,
      productServiceId ?? findAppointmentById.productServiceId,
      date ?? findAppointmentById.date,
    );

    return this.txHost.withTransaction(async () => {
      const result = await this.appointmentsRepository.update({
        id: findAppointmentById.id,
        platformId,
        date,
        shiftId,
        statusId,
        branchId,
        productServiceId,
        note,
        visitType,
      }, participants);

      const shift = await this.workShiftServices.getWorkShiftById(creatorUser.platformId, data.shiftId);

      const updateUpcomingAppointmentRequest = new UpdateCustomerUpcomingAppointmentRequest({
        platformId: creatorUser.platformId,
        body: {
          customerId: data.customerId,
          date: data.date.toISOString(),
          shiftId: data.shiftId,
          shiftStart: shift.start.toISOString(),
          shiftEnd: shift.end.toISOString(),
        },
      });

      const updateCustomerUpcomingAppointment = this.customerGrpcClient.updateCustomerUpcomingAppointment(updateUpcomingAppointmentRequest);

      await firstValueFrom(updateCustomerUpcomingAppointment);

      const updatePromises = customTitleIdsForAppointments?.map(async (customTitleIdsForAppointment, index) => {
        if (subShifts.includes(data.shiftId + index)) {
          const childAppointment = childAppointments.find((appointment) => appointment.shiftId === findAppointmentById.shiftId + index);
          if (!childAppointment) {
            return null;
          }

          const updatedAppointment = await this.appointmentsRepository.update({
            id: childAppointment.id,
            platformId,
            date,
            shiftId: data.shiftId + index,
            statusId,
            branchId,
            productServiceId,
            note,
            visitType,
          }, participants?.filter((p) => customTitleIdsForAppointment.titleIds.includes(p.titleId)));

          if (childAppointment) {
            const updatedAppointment = await this.appointmentsRepository.update({
              id: childAppointment.id,
              platformId,
              customerId,
              date,
              shiftId: data.shiftId + index,
              statusId,
              branchId,
              productServiceId,
              note,
              visitType,
            }, participants?.filter((p) => customTitleIdsForAppointment.titleIds.includes(p.titleId)));

            return updatedAppointment;
          }
        }
      });

      await Promise.all(updatePromises);

      return result;
    });
  }

  async cancelAppointment(platformId: number, id: number) {
    const findAppointmentById = await this.appointmentsRepository.findById(platformId, id, true);

    if (!findAppointmentById) {
      throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_NOT_FOUND);
    }

    const canceledStatus = await this.statusRepository.findByName(platformId, AppointmentStatusNames.CANCELED);

    return this.txHost.withTransaction(async () => {
      const updatedAppointment = await this.appointmentsRepository.cancel({
        id,
        statusId: canceledStatus.id,
      });

      const cancelUpcomingAppointmentRequest = new CancelCustomerUpcomingAppointmentRequest({
        platformId,
        customerId: findAppointmentById.customerId,
      });

      const cancelCustomerUpcomingAppointment = this.customerGrpcClient.cancelCustomerUpcomingAppointment(cancelUpcomingAppointmentRequest);

      await firstValueFrom(cancelCustomerUpcomingAppointment);

      return updatedAppointment;
    });
  }

  async updateCreator(id: number, creatorUser: GetUserDto) {
    return this.appointmentsRepository.updateCreator(id, creatorUser);
  }
}
