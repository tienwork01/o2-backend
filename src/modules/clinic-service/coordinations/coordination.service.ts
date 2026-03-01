import { Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { FindCustomersByIdsRequest, FindCustomersByIdsResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import {
  GetListComplaintByVisitIdsRequest,
  GetListComplaintByVisitIdsResponse,
} from '@n-protos/gen/src/protos/complaint-services_pb';
import { CreateIntegratedPrescriptionRequest } from '@n-protos/gen/src/protos/integration-services_pb';
import { CreateSMSNotificationRequest, CreateSMSNotificationResponse } from '@n-protos/gen/src/protos/notification-services_pb';
import { MarkNotArrivedAppointmentRequest, MarkNotArrivedAppointmentResponse } from '@n-protos/gen/src/protos/schedule-services_pb';
import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { CategoryType } from '@prisma/client';
import { Queue } from 'bullmq';
import { firstValueFrom } from 'rxjs';
import { SaveCheckupFormPdfRequest } from '@n-protos/gen/src/protos/form-services_pb';
import { CategoryRepository } from '../categories/category.repository';
import { NoteRepository } from '../notes/notes.repository';
import { QueueTypeRepository } from '../queue-types/queue-type.repository';
import { QueueRepository } from '../queues/queue.repository';
import { BranchEventType, QueueEventType, SocketConnectionGateway } from '../socket-connections/socket-connection.gateway';
import { VisitMovementRepository } from '../visit-movements/visit-movement.repository';
import { VisitRepository } from '../visits/visit.repository';
import { VisitService } from '../visits/visit.service';
import { AssignStaffParams } from './dto/assign-staff.dto';
import { FilterCoordinationParams } from './dto/filter-coordination.dto';
import { ClinicServiceComplaintRepository } from '../complaints/complaint.repository';

interface CreateSMSParams {
  receiverId: number;
  receiverName: string;
  receiverPhone: string;
  receiverEmail?: string;
  visitId: number;
}

@Injectable()
export class CoordinationService implements OnModuleInit {
  private notificationClient;

  private scheduleClient;

  private customerClient;

  private integrationClient;

  private formClient;

  private complaintClient;

  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly queueTypeRepository: QueueTypeRepository,
    private readonly queueRepository: QueueRepository,
    private readonly visitMovementRepository: VisitMovementRepository,
    private readonly visitRepository: VisitRepository,
    private readonly visitService: VisitService,
    private readonly noteRepository: NoteRepository,
    private readonly socketGateway: SocketConnectionGateway,
    private readonly complaintRepository: ClinicServiceComplaintRepository,
    @InjectQueue('notification') private notificationQueue: Queue,
    @Inject('FORM_GRPC_SERVICE') private readonly formGrpc: ClientGrpc,
    @Inject('NOTIFICATION_GRPC_SERVICE') private readonly notificationGrpc: ClientGrpc,
    @Inject('SCHEDULE_GRPC_SERVICE') private readonly scheduleGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('INTEGRATION_GRPC_SERVICE') private readonly integrationGrpc: ClientGrpc,
    @Inject('COMPLAINT_GRPC_SERVICE') private readonly complaintGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.notificationClient = this.notificationGrpc.getService('NotificationServices');
    this.scheduleClient = this.scheduleGrpc.getService('ScheduleServices');
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.integrationClient = this.integrationGrpc.getService('IntegrationServices');
    this.formClient = this.formGrpc.getService('FormServices');
    this.complaintClient = this.complaintGrpc.getService('ComplaintServices');
  }

  async findQueueByBranchForCoordinator(platformId: number, branchId: number) {
    const isExist = await this.categoryRepository.checkCategoriesExistence([branchId], platformId, CategoryType.branch);
    if (!isExist) {
      throw new BaseException(Errors.CLINIC.CATEGORY_NOT_FOUND);
    }

    return this.queueTypeRepository.findQueueByBranchForCoordinator(platformId, branchId);
  }

  async assignStaff(platformId: number, assignStaff: AssignStaffParams) {
    const existVisitMovement = await this.visitMovementRepository.getOneByVisitId(platformId, assignStaff.visitId);
    const visitMovement = await this.visitMovementRepository.assignStaff(platformId, existVisitMovement.id, assignStaff);
    this.updateBranch('updateVisit', visitMovement.queue.branchId, visitMovement);
    this.updateQueue('updateVisit', visitMovement.queue.id, visitMovement);
  }

  async getVisits(platformId: number, filter: FilterCoordinationParams) {
    let customers = [];
    const visits = await this.visitMovementRepository.getVisits(platformId, filter);

    const visitIds = visits.map((visit) => visit.visitId);

    const totalWaitingTimeByVisits = await this.visitMovementRepository.getTotalWaitingTimeByVisits(platformId, visitIds);

    const notes = await this.noteRepository.findByIds(platformId, visitIds);

    const notesByVisitId = notes.reduce((acc, note) => {
      if (!acc[note.visitId]) {
        acc[note.visitId] = [];
      }
      acc[note.visitId].push(note);
      return acc;
    }, {});

    const customerIds = [...new Set(visits.map((visit) => visit.visit.customerId))];

    if (customerIds.length > 0) {
      const findCustomersByIdsBody = new FindCustomersByIdsRequest({
        platformId,
        customerIds,
      });

      const findCustomersByIds = this.customerClient.findCustomersByIds(findCustomersByIdsBody);
      const response = new FindCustomersByIdsResponse(await firstValueFrom(findCustomersByIds));
      customers = response.customers;
    }

    const branch = await this.categoryRepository.findCategoryById(filter.branchId, platformId);

    const visitMovementIds = visits.map((visit) => visit.id);
    const complaintsFromRepository = await this.complaintRepository.findComplaintsByVisitIdsOrVisitMovementIds(platformId, visitIds, visitMovementIds);

    let complaintsFromGrpc = [];
    if (visitIds.length > 0) {
      const getListComplaintByVisitIdsBody = new GetListComplaintByVisitIdsRequest({
        platformId,
        visitIds,
      });
      const getListComplaintByVisitIds = this.complaintClient.getListComplaintByVisitIds(getListComplaintByVisitIdsBody);
      const { complaints: complaintsResponse } = new GetListComplaintByVisitIdsResponse(await firstValueFrom(getListComplaintByVisitIds));
      complaintsFromGrpc = complaintsResponse;
    }

    const result = visits.map((visit) => {
      const customer = customers.find((c) => c.id === visit.visit.customerId);
      const totalPreviousWaitingTime = totalWaitingTimeByVisits.find((t) => t.visitId === visit.visitId)?.totalWaitingTimeMinutes || 0;

      const complaintsFromRepo = complaintsFromRepository.filter((c) => c.visitId === visit.visitId || c.visitMovementId === visit.id);

      const complaintsByVisitId = complaintsFromGrpc.filter((complaint) => complaint.visitId === visit.visitId);

      // Merge legacy fields into gRPC complaints to form a single complaints array
      const mergedComplaints = complaintsByVisitId.map((complaint) => {
        const legacy = complaintsFromRepo.find((c) => c.complaintId === complaint.id);
        return {
          ...complaint,
          visitMovementId: legacy?.visitMovementId ?? null,
          branchId: legacy?.branchId ?? null,
        };
      });

      return {
        ...visit,
        visit: {
          ...visit.visit,
          customerBirth: customer?.birth,
          customerGuardians: customer?.guardians || [],
        },
        notes: notesByVisitId[visit.visitId] || [],
        totalPreviousWaitingTime,
        maxCustomerWaitingTimeBranch: (branch?.metadata as { maxCustomerWaitingTime?: number })?.maxCustomerWaitingTime || 0,
        complaints: mergedComplaints,
      };
    });

    return result;
  }

  async getMyQueues(platformId: number, staffId: number, branchId: number) {
    return this.queueRepository.getMyQueue(platformId, staffId, branchId);
  }

  async getMyQueuesByQueueId(platformId: number, staffId: number, queueId: number, search?: string) {
    return this.queueRepository.getMyQueueByQueueId(platformId, staffId, queueId, search);
  }

  async toggleVisitMovement(platformId: number, id: number, isHidden: boolean) {
    const visitMovement = await this.visitMovementRepository.toggle(platformId, id, isHidden);
    this.updateBranch('toggleVisit', visitMovement.queue.branchId, visitMovement);
    this.updateQueue('toggleVisit', visitMovement.queue.id, visitMovement);
    return visitMovement;
  }

  async deleteVisit(creatorUser: GetUserDto, visitId: number) {
    const { platformId } = creatorUser;
    const visitMovement = await this.visitMovementRepository.getOneByVisitId(platformId, visitId);
    if (!visitMovement) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }
    await this.visitRepository.delete(platformId, visitId);

    const newVisitMovement = {
      ...visitMovement,
      isActive: false,
    };

    if (visitMovement.visit.referenceCode) {
      const markNotArrivedBody = new MarkNotArrivedAppointmentRequest(
        {
          platformId,
          appointmentId: Number(visitMovement.visit.referenceCode),
        },
      );
      const notArrivedAppointment = this.scheduleClient.markNotArrived(markNotArrivedBody);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-new
      new MarkNotArrivedAppointmentResponse( // eslint-disable-line no-unused-vars
        await firstValueFrom(notArrivedAppointment),
      );
    }

    this.updateBranch('deleteVisit', visitMovement.queue.branchId, newVisitMovement);
    this.updateQueue('deleteVisit', visitMovement.queue.id, newVisitMovement);
  }

  async closeVisit(creatorUser: GetUserDto, visitId: number) {
    const { platformId } = creatorUser;
    const visitMovement = await this.visitMovementRepository.getOneByVisitId(platformId, visitId);
    if (!visitMovement) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    const visit = await this.visitService.closeVisit(creatorUser, visitId);

    const newVisitMovement = {
      ...visitMovement,
      isActive: false,
    };
    this.updateBranch('closeVisit', visitMovement.queue.branchId, newVisitMovement);
    this.updateQueue('closeVisit', visitMovement.queue.id, newVisitMovement);

    const notificationData = {
      receiverId: visit.customerId,
      receiverName: visit.customerName,
      receiverPhone: visit.customerPhone,
      visitId,
      type: 'REVIEW',
    };

    // Add notification creating job to the queue
    await this.notificationQueue.add('createNotification', { user: creatorUser, data: notificationData });

    // Call grpc to create integrated prescription
    const createIntegratedPrescriptionRequest = new CreateIntegratedPrescriptionRequest({
      platformId,
      visitId,
      customerId: visit.customerId,
    });
    const createIntegratedPrescription = this.integrationClient.createIntegratedPrescription(createIntegratedPrescriptionRequest);

    await firstValueFrom(createIntegratedPrescription);

    if (visit.isCheckupFormFilledV2 === true) {
      await firstValueFrom(this.formClient.saveCheckupFormPdf(new SaveCheckupFormPdfRequest({
        platformId,
        referenceCode: visit.id.toString(),
      })));
    }

    return visit;
  }

  async toggleReceivingQueue(platformId: number, id: number, isReceiving: boolean) {
    const queue = await this.queueRepository.toggle(platformId, id, isReceiving);

    this.updateBranch('toggleQueue', queue.branchId);
    this.updateQueue('toggleQueue', queue.id);
  }

  private updateBranch(event: BranchEventType, branchId: number, data?: any) {
    this.socketGateway.server.to(`branch_${branchId}`).emit(event, {
      message: 'Success',
      data,
    });
  }

  private updateQueue(event: QueueEventType, queueId: number, data?: any) {
    // Emit an event to all clients in the specific queue to update their data
    this.socketGateway.server.to(`queue_${queueId}`).emit(event, {
      message: 'Success',
      data,
    });
  }

  async createSMSNotification(user: GetUserDto, data: CreateSMSParams) {
    const createSMSNotificationRequest = new CreateSMSNotificationRequest({
      user,
      body: data,
    });

    const notification = this.notificationClient.createSMSNotification(createSMSNotificationRequest);

    const result = new CreateSMSNotificationResponse(await firstValueFrom(notification));

    return result;
  }
}
