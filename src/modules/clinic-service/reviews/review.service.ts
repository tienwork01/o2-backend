import { COMMON_CONSTANT, Errors } from '@n-constants';
import { EXPORT_REVIEW_MAPPING, REVIEW_TYPE } from '@n-constants/mapping.constant';
import { BaseException } from '@n-exceptions';
import { CreateComplaintRequest, CreateComplaintResponse } from '@n-protos/gen/src/protos/complaint-services_pb';
import { makePaginationResponse } from '@n-utils';
import { mapKeys } from '@n-utils/map-key.util';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { Prisma, ReviewType } from '@prisma/client';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { QueueRepository } from '../queues/queue.repository';
import { VisitRepository } from '../visits/visit.repository';
import { CreateReviewsDto } from './dto/create-review.dto';
import { FilterReviewsParams } from './dto/filter-review.dto';
import { ReviewRepository } from './review.repository';

@Injectable()
export class ReviewService {
  private complaintGrpcClient;

  private timezone = 'Asia/Ho_Chi_Minh';

  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly visitRepository: VisitRepository,
    private readonly queueRepository: QueueRepository,
    @Inject('COMPLAINT_GRPC_SERVICE') private readonly complaintGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.complaintGrpcClient = this.complaintGrpc.getService('ComplaintServices');
  }

  async findAll(platformId: number, filter: FilterReviewsParams) {
    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE, refIds } = filter;
    const data = await this.reviewRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.reviewRepository.count(
      platformId,
      filter,
    );

    const sumRating = refIds?.length ? (await this.reviewRepository.getSumRating(
      platformId,
      filter,
    ))?.sumRating : 0;

    const paginationResponse = makePaginationResponse(data, page, pageSize, Number(count));

    return { ...paginationResponse, sumRating };
  }

  async export(platformId: number, filter: FilterReviewsParams, limit: number, offset: number) {
    const reviews = await this.reviewRepository.export(platformId, filter, limit, offset);
    const formatted = reviews.map((item) => mapKeys({
      id: item.id,
      customerId: item.customerId,
      customerName: item.customerName,
      visitId: item.visitId,
      branchName: item.branchName,
      productServiceName: item.productServiceName,
      reviewType: REVIEW_TYPE[item.type as keyof typeof REVIEW_TYPE]?.name,
      reviewed: item.refId
        ? `${item.refName} - ${item.refCategoryName}`
        : REVIEW_TYPE[item.type as keyof typeof REVIEW_TYPE]?.name,
      rating: item.rating,
      note: item.note,
      createdAt: moment.tz(item.createdAt, this.timezone).format('DD/MM/YYYY HH:mm'),
    }, EXPORT_REVIEW_MAPPING));

    return formatted;
  }

  async create(data: CreateReviewsDto, platformId: number, customerId: number) {
    const { visitId } = data;

    const visit = await this.visitRepository.getOne(platformId, visitId);
    if (visit.customerId !== customerId) throw new BaseException(Errors.CLINIC.NOT_PERMIT_TO_CREATE_REVIEW);

    const newData: Prisma.ClinicServiceReviewUncheckedCreateInput[] = data.reviews.map((review) => ({
      ...review,
      visitId,
      platformId,
      customerId: visit.customerId,
      customerName: visit.customerName,
      customerPhone: visit.customerPhone,
      productServiceId: visit.productServiceId,
    }));

    const reviews = await this.reviewRepository.getByVisitId(platformId, visitId);
    if (reviews.length) throw new BaseException(Errors.CLINIC.REVIEW_EXISTED);
    const existedReviews = await this.reviewRepository.create(newData);

    newData.forEach(async (review) => {
      try {
        if (review.rating <= 3 && review.rating >= 1) {
          await this.createComplaint(platformId, {
            branchId: review.branchId,
            customerId: visit.customerId,
            note: review.note,
            staffId: review.refId,
            rating: review.rating,
            titleName: REVIEW_TYPE[review.type as keyof typeof REVIEW_TYPE]?.name,
            visitId,
          });
        }
        // eslint-disable-next-line no-empty
      } catch (error) { }
    });

    return existedReviews;
  }

  async getTypes() {
    return Object.values(ReviewType);
  }

  async getByVisitId(platformId: number, visitId: number) {
    return this.reviewRepository.getByVisitId(platformId, visitId);
  }

  async getById(platformId: number, id: number) {
    return this.reviewRepository.getById(platformId, id);
  }

  async createComplaint(platformId: number, body: {
    customerId: number,
    branchId: number,
    note: string,
    staffId: number,
    rating: number,
    titleName: string,
    visitId: number,
  }) {
    const complaintBody = new CreateComplaintRequest(
      {
        platformId,
        body: {
          type: 'COMPLAINT',
          customerId: body.customerId,
          branchId: body.branchId,
          issue: body.note,
          staffId: body.staffId,
          rating: body.rating,
          titleName: body.titleName,
          visitId: body.visitId,
        },
      },
    );

    const complaint = this.complaintGrpcClient.createComplaint(complaintBody);

    const result = new CreateComplaintResponse(await firstValueFrom(complaint));

    return result;
  }
}
