import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { ComplaintsService } from './complaints/complaints.service';
import { CreateComplaintDto } from './complaints/dto/create-complaint.dto';

@Controller()
export class ComplaintServiceGrpcController {
  constructor(
    private readonly complaintService: ComplaintsService,
  ) { }

  @GrpcMethod('ComplaintServices', 'CreateComplaint')
  async createComplaintGrpc(
    data: {
      platformId: number,
      body: CreateComplaintDto,
    },
  ) {
    return this.complaintService.createComplaint(data.platformId, data.body);
  }

  @GrpcMethod('ComplaintServices', 'CreateComplaintForLongWait')
  async createComplaintForLongWaitGrpc(
    data: {
      platformId: number,
      customerId: number,
      branchId: number,
      titleName: string,
      groupTopicName: string,
      topicName: string,
      issue: string,
      visitId: number,
    },
  ) {
    const complaintId = await this.complaintService.createComplaintForLongWait(
      data.platformId,
      data.customerId,
      data.branchId,
      data.titleName,
      data.groupTopicName,
      data.topicName,
      data.issue,
      data.visitId,
    );

    return {
      createdComplaintId: complaintId,
    };
  }

  @GrpcMethod('ComplaintServices', 'CreateComplaintForClinicLongWait')
  async createComplaintForClinicLongWaitGrpc(
    data: {
      platformId: number,
      customerId: number,
      branchId: number,
      titleName: string,
      groupTopicName: string,
      topicName: string,
      issue: string,
      visitId: number,
    },
  ) {
    const complaintId = await this.complaintService.createComplaintForLongWait(
      data.platformId,
      data.customerId,
      data.branchId,
      data.titleName,
      data.groupTopicName,
      data.topicName,
      data.issue,
      data.visitId,
    );

    return {
      createdComplaintId: complaintId,
    };
  }

  @GrpcMethod('ComplaintServices', 'getListComplaintByVisitIds')
  async getListComplaintByVisitIdsGrpc(
    data: {
      platformId: number,
      visitIds: number[],
    },
  ) {
    const complaints = await this.complaintService.getListComplaintByVisitIds(data.platformId, data.visitIds);

    return {
      complaints: complaints.map((complaint) => ({
        ...complaint,
        topics: complaint.topics.map((topic) => ({
          id: topic.topic.id,
          name: topic.topic.name,
        })),
      })),
    };
  }
}
