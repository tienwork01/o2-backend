import { GetUserDto } from '@n-dtos';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ScheduleServiceAppointment } from '@prisma/client';
import { FindVisitCountByCustomerIdsRequest, FindVisitCountByCustomerIdsResponse } from '@n-protos/gen/src/protos/clinic-services_pb';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { StatusRepository } from '@n-modules/schedule-service/status/status.repository';
import { AppointmentStatusNames } from '@n-constants';
import { AppointmentsRepository } from '../appointments.repository';
import { UpdateAppointmentDto } from '../dto/update-appointment.dto';
import { CreateAppointmentDto } from '../dto/create-appointment.dto';
import { SettingsRepository } from '../../settings/settings.repository';

@Injectable()
export class AppointmentsJobService implements OnModuleInit {
  private clinicClient;

  constructor(
    private readonly appointmentsRepository: AppointmentsRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly statusRepository: StatusRepository,
    private readonly settingsRepository: SettingsRepository,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
  }

  async createAppointment(creatorUser: GetUserDto, data: CreateAppointmentDto): Promise<ScheduleServiceAppointment> {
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
      note,
    } = data;

    const existAppointment = await this.appointmentsRepository.findByCustomerIdAndDate(platformId, customerId, new Date(date));

    if (existAppointment) {
      const getStaffIds = (arr) =>
        arr.map(item => item.staffId).sort((a, b) => a - b);

      const array1Ids = getStaffIds(participants);
      const array2Ids = getStaffIds(existAppointment.participants);

      const isSameStaffIds =
        array1Ids.length === array2Ids.length &&
        array1Ids.every((id, index) => id === array2Ids[index]);
      if (existAppointment.branchId === branchId && existAppointment.shiftId === shiftId &&
        existAppointment.productServiceId === productServiceId && isSameStaffIds
      ) {
        return existAppointment;
      }
    }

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

    const canceledStatus = await this.statusRepository.findByName(creatorUser.platformId, AppointmentStatusNames.CANCELED);


    let titleWithMaxShiftsCount;
    const scheduleSettings = await this.settingsRepository.findActiveByTitleIds(creatorUser.platformId, participants.map(p => p.titleId));

    if (!!participants?.length) {
      if (participants?.length > 1) {
        // Lấy max shiftsCount của các participant tham gia
        const participantTitleIds = participants.map(p => p.titleId);
        const participantSettings = scheduleSettings.filter(setting => participantTitleIds.includes(setting.titleId));
        titleWithMaxShiftsCount = participantSettings.reduce((acc, curr) => {
          if (!acc) return curr;
          return acc.shiftsCount > curr.shiftsCount ? acc : curr;
        });
      } else if (participants?.length === 1) {
        // Lấy shiftsCount của chính participant đó
        titleWithMaxShiftsCount = scheduleSettings.find(setting => setting.titleId === participants[0].titleId);
      }
    }

    const filteredScheduleSettings = scheduleSettings.filter(setting => setting.shiftsCount > 1);

    return this.txHost.withTransaction(async () => {
      await this.appointmentsRepository
        .updateStatusAppointmentsByCustomerId(creatorUser.platformId, data.customerId, canceledStatus.id);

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
        note,
        visitCount,
      }, participants);
      if (filteredScheduleSettings?.length > 0 && titleWithMaxShiftsCount) {
        for (const setting of filteredScheduleSettings) {
          if (setting.shiftsCount <= 1) continue;

          const childrenParticipants = participants.filter(p => p.titleId === setting.titleId);
          for (let i = 1; i < setting.shiftsCount; i += 1) {
            await this.appointmentsRepository.create({
              platformId,
              customerId,
              customerPhone,
              customerName,
              customerAvatarUrl,
              date,
              statusId,
              branchId,
              productServiceId,
              creatorId,
              creatorName,
              creatorPhone,
              creatorAvatarUrl,
              note,
              visitCount,
              shiftId: createdAppointment.shiftId + i,
              parentId: createdAppointment.id,
            }, childrenParticipants);
          }
        }
      }

      return createdAppointment;
    });
  }

  async updateAppointment(id: number, creatorUser: GetUserDto, data: UpdateAppointmentDto) {
    const {
      participants,
    } = data;

    return this.txHost.withTransaction(async () => {
      const updatedAppointment = await this.appointmentsRepository.update({
        id,
      }, participants);

      return updatedAppointment;
    });
  }
}
