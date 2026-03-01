/* eslint-disable no-continue */
import { Errors } from '@n-constants';
import { COMPLAINT_TYPES, EXPORT_COMPLAINT_MAPPING } from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { BaseException } from '@n-exceptions';
import { FindStaffByIdRequest, FindStaffByIdResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import { GetVisitByIdRequest, GetVisitByIdResponse } from '@n-protos/gen/src/protos/clinic-services_pb';
import {
  FindCustomerByIdRequest,
  FindCustomerByIdResponse,
  FindCustomersByIdsRequest,
  FindCustomersByIdsResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { makePaginationResponse, parseToISODate } from '@n-utils';
import { mapKeys } from '@n-utils/map-key.util';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  CategoryType,
  ComplaintServiceCategory,
  ComplaintType,
  Prisma,
} from '@prisma/client';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { CategoryRepository } from '../categories/category.repository';
import { ComplaintsRepository } from './complaints.repository';
import { CreateComplaintDto } from './dto/create-complaint.dto';
import { CreatorInfo } from './dto/creator-info.dto';
import { FilterComplaintParams } from './dto/filter-complaint.dto';
import { ImportComplaintParams } from './dto/import-complaint.dto';
import { UpdateComplaintDto } from './dto/update-customer.dto';

@Injectable()
export class ComplaintsService implements OnModuleInit {
  private authGrpcClient;

  private customerClient;

  private clinicClient;

  private readonly DEFAULT_LEVEL_NAME = 'Trung bình';

  private readonly DEFAULT_STATUS_NAME = 'Chưa xử lý';

  private readonly DEFAULT_GROUP_TOPIC_NAME = 'Chưa xác định';

  private readonly DEFAULT_TOPIC_NAME = 'Chưa xác định';

  constructor(
    private readonly complaintRepository: ComplaintsRepository,
    private readonly categoryRepository: CategoryRepository,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
  }

  async createComplaint(platformId: number, data: CreateComplaintDto, creatorInfo?: CreatorInfo) {
    const {
      images, staffId, topicIds, processorId, ...rest
    } = data;

    let title: ComplaintServiceCategory | null = null;

    // check branch exits
    if (rest.branchId) {
      const branchExists = await this.categoryRepository.checkCategoriesExistence([rest.branchId], platformId, CategoryType.branch);
      if (!branchExists) {
        throw new BaseException(Errors.COMPLAINT.BRANCH_NOT_FOUND);
      }
    }

    // check group topic exits
    if (rest.groupTopicId) {
      const groupTopicExists = await this.categoryRepository.checkCategoriesExistence([rest.groupTopicId], platformId, CategoryType.complaint_group_topic);
      if (!groupTopicExists) {
        throw new BaseException(Errors.COMPLAINT.GROUP_TOPIC_NOT_FOUND);
      }
    }

    // check topic exits
    if (topicIds) {
      const topicExists = await this.categoryRepository.checkCategoriesExistence(topicIds, platformId, CategoryType.complaint_topic);
      if (!topicExists) {
        throw new BaseException(Errors.COMPLAINT.TOPIC_NOT_FOUND);
      }
    }

    // check title exits
    if (rest.titleId) {
      const titleExists = await this.categoryRepository.checkCategoriesExistence([rest.titleId], platformId, CategoryType.complaint_title);
      if (!titleExists) {
        throw new BaseException(Errors.COMPLAINT.TITLE_NOT_FOUND);
      }
    } else if (rest.titleName) {
      title = await this.categoryRepository.getCategoryByName(rest.titleName, platformId, CategoryType.complaint_title);
    }

    // check level exits
    if (rest.levelId) {
      const levelExists = await this.categoryRepository.checkCategoriesExistence([rest.levelId], platformId, CategoryType.complaint_level);
      if (!levelExists) {
        throw new BaseException(Errors.COMPLAINT.LEVEL_NOT_FOUND);
      }
    }

    // check status exits
    if (rest.statusId) {
      const statusExists = await this.categoryRepository.checkCategoriesExistence([rest.statusId], platformId, CategoryType.complaint_status);
      if (!statusExists) {
        throw new BaseException(Errors.COMPLAINT.STATUS_NOT_FOUND);
      }
    }

    // check contact source exits
    if (rest.contactSourceId) {
      const contactSourceExists = await this.categoryRepository.checkCategoriesExistence([rest.contactSourceId], platformId, CategoryType.complaint_contact_source);
      if (!contactSourceExists) {
        throw new BaseException(Errors.COMPLAINT.CONTACT_SOURCE_NOT_FOUND);
      }
    }

    // check scope exits
    if (rest.scopeId) {
      const scopeExists = await this.categoryRepository.checkCategoriesExistence([rest.scopeId], platformId, CategoryType.complaint_scope);
      if (!scopeExists) {
        throw new BaseException(Errors.COMPLAINT.SCOPE_NOT_FOUND);
      }
    }

    // check staff exits
    let staff;
    if (staffId) {
      const findStaffByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [staffId],
      });
      const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
      const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
      [staff] = result.staffs;

      if (!staff) {
        throw new BaseException(Errors.COMPLAINT.STAFF_NOT_FOUND);
      }
    }

    // check processor exits
    let processor;
    if (processorId) {
      const findProcessorByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [processorId],
      });
      const findProcessorById = this.authGrpcClient.findStaffById(findProcessorByIdRequest);
      const processorResult = new FindStaffByIdResponse(await firstValueFrom(findProcessorById));
      [processor] = processorResult.staffs;

      if (!processor) {
        throw new BaseException(Errors.CLINIC.STAFF_NOT_FOUND);
      }
    }

    // check customer exists
    const findCustomerByIdBody = new FindCustomerByIdRequest(
      {
        platformId,
        customerId: rest.customerId,
      },
    );
    const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);
    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(findCustomerById),
    );
    if (!customer) {
      throw new BaseException(Errors.CLINIC.CUSTOMER_NOT_FOUND);
    }

    // Check visit exists
    if (rest.visitId) {
      const findVisitByIdRequest = new GetVisitByIdRequest({
        platformId,
        id: rest.visitId,
      });
      const findVisitById = this.clinicClient.getVisitById(findVisitByIdRequest);
      const visit = new GetVisitByIdResponse(await firstValueFrom(findVisitById));
      if (!visit) {
        throw new BaseException(Errors.COMPLAINT.VISIT_NOT_FOUND);
      }

      if (visit.customerId !== customer.id) {
        throw new BaseException(Errors.COMPLAINT.CUSTOMER_NOT_MATCH_VISIT);
      }
    }

    const levelDefault = await this.categoryRepository.getCategoryByName(this.DEFAULT_LEVEL_NAME, platformId, CategoryType.complaint_level);
    const statusDefault = await this.categoryRepository.getCategoryByName(this.DEFAULT_STATUS_NAME, platformId, CategoryType.complaint_status);
    const groupTopicDefault = await this.categoryRepository.getCategoryByName(this.DEFAULT_GROUP_TOPIC_NAME, platformId, CategoryType.complaint_group_topic);
    const topicDefault = await this.categoryRepository.getCategoryByName(this.DEFAULT_TOPIC_NAME, platformId, CategoryType.complaint_topic);

    const newDataComplaint = {
      platformId,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      staffId: staff?.staffId,
      staffName: staff?.staffName,
      staffTitleId: staff?.staffTitleId,
      processorId: processor?.staffId,
      processorName: processor?.staffName,
      processorTitleId: processor?.staffTitleId,
      creatorId: creatorInfo?.creatorId,
      creatorName: creatorInfo?.creatorName,
      creatorTitleId: creatorInfo?.creatorTitleIds[0],
      processedAt: processor?.processorId ? new Date() : undefined,
      ...rest,
      complaintDate: rest.complaintDate ? new Date(rest.complaintDate) : new Date(),
      titleId: rest.titleId || title?.id,
      titleName: undefined,
      levelId: rest.levelId || levelDefault?.id,
      statusId: rest.statusId || statusDefault?.id,
      groupTopicId: rest.groupTopicId || groupTopicDefault?.id,
    };

    let topics = [];
    if (topicIds?.length > 0) {
      topics = topicIds.map((topicId) => ({ topicId, platformId }));
    } else if (topicDefault) {
      topics = [{ topicId: topicDefault.id, platformId }];
    }

    const createComplaint = await this.complaintRepository.createComplaint(
      newDataComplaint,
      images?.map((url) => ({ url, platformId })) ?? [],
      topics,
    );

    return createComplaint;
  }

  async findAll(platformId: number, filter: FilterComplaintParams) {
    const { page, pageSize } = filter;

    const data = await this.complaintRepository.findAll(
      platformId,
      filter,
    );

    const count = await this.complaintRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async updateComplaintById(
    platformId: number,
    id: number,
    data: UpdateComplaintDto,
  ) {
    const {
      images,
      staffId,
      processorId,
      customerId,
      topicIds,
      branchId,
      departmentId,
      titleId,
      levelId,
      statusId,
      contactSourceId,
      scopeId,
      groupTopicId,
      visitId,
      ...rest
    } = data;

    const newDataComplaint: Prisma.ComplaintServiceComplaintUncheckedUpdateInput = {
      ...rest,
    };

    // check complaint exits
    const complaint = await this.complaintRepository.findOneById(platformId, id);
    if (!complaint) {
      throw new BaseException(Errors.COMPLAINT.COMPLAINT_NOT_FOUND);
    }

    // check branch exits
    if (branchId) {
      const branchExists = await this.categoryRepository.checkCategoriesExistence([branchId], platformId, CategoryType.branch);
      if (!branchExists) {
        throw new BaseException(Errors.COMPLAINT.BRANCH_NOT_FOUND);
      }
      newDataComplaint.branchId = branchId;
    }

    // check group topic exits
    if (groupTopicId) {
      const groupTopicExists = await this.categoryRepository.checkCategoriesExistence([groupTopicId], platformId, CategoryType.complaint_group_topic);
      if (!groupTopicExists) {
        throw new BaseException(Errors.COMPLAINT.GROUP_TOPIC_NOT_FOUND);
      }
      newDataComplaint.groupTopicId = groupTopicId;
    }

    // check department exits
    if (departmentId) {
      const departmentExists = await this.categoryRepository.checkCategoriesExistence([departmentId], platformId, CategoryType.department);
      if (!departmentExists) {
        throw new BaseException(Errors.COMPLAINT.DEPARTMENT_NOT_FOUND);
      }
      newDataComplaint.departmentId = departmentId;
    }

    // check title exits
    if (topicIds) {
      const topicExists = await this.categoryRepository.checkCategoriesExistence(topicIds, platformId, CategoryType.complaint_topic);
      if (!topicExists) {
        throw new BaseException(Errors.COMPLAINT.TOPIC_NOT_FOUND);
      }
    }

    // check title exits
    if (titleId) {
      const titleExists = await this.categoryRepository.checkCategoriesExistence([titleId], platformId, CategoryType.complaint_title);
      if (!titleExists) {
        throw new BaseException(Errors.COMPLAINT.TITLE_NOT_FOUND);
      }
      newDataComplaint.titleId = titleId;
    }

    // check level exits
    if (levelId) {
      const levelExists = await this.categoryRepository.checkCategoriesExistence([levelId], platformId, CategoryType.complaint_level);
      if (!levelExists) {
        throw new BaseException(Errors.COMPLAINT.LEVEL_NOT_FOUND);
      }
      newDataComplaint.levelId = levelId;
    }

    // check status exits
    if (statusId) {
      const statusExists = await this.categoryRepository.checkCategoriesExistence([statusId], platformId, CategoryType.complaint_status);
      if (!statusExists) {
        throw new BaseException(Errors.COMPLAINT.STATUS_NOT_FOUND);
      }
      newDataComplaint.statusId = statusId;
    }

    // check contact source exits
    if (contactSourceId) {
      const contactSourceExists = await this.categoryRepository.checkCategoriesExistence([contactSourceId], platformId, CategoryType.complaint_contact_source);
      if (!contactSourceExists) {
        throw new BaseException(Errors.COMPLAINT.CONTACT_SOURCE_NOT_FOUND);
      }
      newDataComplaint.contactSourceId = contactSourceId;
    }

    // check scope exits
    if (scopeId) {
      const scopeExists = await this.categoryRepository.checkCategoriesExistence([scopeId], platformId, CategoryType.complaint_scope);
      if (!scopeExists) {
        throw new BaseException(Errors.COMPLAINT.SCOPE_NOT_FOUND);
      }

      newDataComplaint.scopeId = scopeId;
    }

    // check staff exits
    if (staffId) {
      const findStaffByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [staffId],
      });
      const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
      const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
      const staff = result.staffs[0];

      if (!staff) {
        throw new BaseException(Errors.COMPLAINT.STAFF_NOT_FOUND);
      }
      newDataComplaint.staffId = staffId;
      newDataComplaint.staffName = staff.staffName;
      newDataComplaint.staffTitleId = staff.staffTitleId;
    }

    // check processor exits
    if (processorId) {
      const findProcessorByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [processorId],
      });
      const findProcessorById = this.authGrpcClient.findStaffById(findProcessorByIdRequest);
      const processorResult = new FindStaffByIdResponse(await firstValueFrom(findProcessorById));
      const processor = processorResult.staffs[0];

      if (!processor) {
        throw new BaseException(Errors.COMPLAINT.STAFF_NOT_FOUND);
      }
      newDataComplaint.processorId = processorId;
      newDataComplaint.processorName = processor.staffName;
      newDataComplaint.processorTitleId = processor.staffTitleId;
      if (complaint.processorId !== processorId) {
        newDataComplaint.processedAt = new Date();
      }
    }

    // Check visit exists
    if (visitId) {
      const findVisitByIdRequest = new GetVisitByIdRequest({
        platformId,
        id: visitId,
      });
      const findVisitById = this.clinicClient.getVisitById(findVisitByIdRequest);
      const visit = new GetVisitByIdResponse(await firstValueFrom(findVisitById));
      if (!visit) {
        throw new BaseException(Errors.COMPLAINT.VISIT_NOT_FOUND);
      }

      if (visit.customerId !== complaint.customerId) {
        throw new BaseException(Errors.COMPLAINT.CUSTOMER_NOT_MATCH_VISIT);
      }

      newDataComplaint.visitId = visitId;
    }

    // If topicIds is not provided, keep existing topics
    const topicsToUpdate = topicIds !== undefined && topicIds !== null
      ? topicIds
      : complaint.topics?.map((t) => t.topic?.id).filter((topicId) => topicId !== undefined) || [];

    const newComplaint = await this.complaintRepository.updateComplainById(
      platformId,
      id,
      newDataComplaint,
      images || [],
      topicsToUpdate,
    );

    return newComplaint;
  }

  async findComplaintsWithoutPagination(
    platformId: number,
    filter: FilterComplaintParams,
  ) {
    const data = await this.complaintRepository.findComplaintsWithoutPagination(
      platformId,
      filter,
    );

    const groupTopics = await this.categoryRepository.getForTemplate(platformId, CategoryType.complaint_group_topic);

    const mappedData = data.map((complaint) => {
      let groupTopic;
      if (complaint.topics && complaint.topics.length > 0) {
        complaint.topics.forEach((topic) => {
          const { metadata } = topic.topic;
          if (typeof metadata === 'object' && metadata !== null) {
            const { complaintGroupTopicId } = (metadata as { complaintGroupTopicId?: number });
            if (complaintGroupTopicId !== undefined) {
              groupTopic = groupTopics.find((item) => item.id === complaintGroupTopicId);
            }
          }
        });
      }
      return {
        ...complaint,
        groupTopic,
      };
    });

    return makePaginationResponse(mappedData, 1, mappedData.length, mappedData.length);
  }

  async export(platformId: number, filter: FilterComplaintParams, limit: number, offset: number) {
    const page = Math.floor(offset / limit) + 1;
    const pageSize = limit;

    const data = await this.complaintRepository.findAll(
      platformId,
      { ...filter, page, pageSize },
    );

    const formatted = data.map((complaint) => mapKeys({
      customerId: complaint.customerId ?? '-',
      customerName: complaint.customerName ?? '-',
      typeName: COMPLAINT_TYPES[complaint.type as keyof typeof COMPLAINT_TYPES]?.name ?? '-',
      branchName: complaint.branch?.name ?? '-',
      levelName: complaint.level?.name ?? '-',
      titleName: complaint.title?.name ?? '-',
      groupTopicName: complaint?.groupTopic?.name ?? '-',
      topicNames: complaint?.topics?.map((t) => t.topic?.name).filter(Boolean).join(', ') ?? '-',
      scopeName: complaint.scope?.name ?? '-',
      staffName: complaint.staffName ?? '-',
      rating: complaint.rating ?? '-',
      issue: complaint.issue ?? '-',
      imageUrls: complaint?.images?.map((img) => img.url).filter(Boolean).join(', ') ?? '-',
      processorName: complaint.processorName ?? '-',
      solution: complaint.solution ?? '-',
      processedAt: complaint.processedAt
        ? moment.tz(complaint.processedAt, TIMEZONE_VN).format('DD/MM/YYYY')
        : '-',
      statusName: complaint.status?.name ?? '-',
      complaintDate: complaint.complaintDate
        ? moment.tz(complaint.complaintDate, TIMEZONE_VN).format('DD/MM/YYYY')
        : '-',
      creatorName: complaint.creatorName ?? 'Hệ thống',
      createdAt: complaint.createdAt
        ? moment.tz(complaint.createdAt, TIMEZONE_VN).format('DD/MM/YYYY')
        : '-',
    }, EXPORT_COMPLAINT_MAPPING));

    return formatted;
  }

  async getTemplate(platformId: number) {
    const complaints = await this.complaintRepository.getTemplate(platformId);
    const complaintTitles = await this.categoryRepository.getForTemplate(platformId, CategoryType.complaint_title);
    const complaintGroupTopics = await this.categoryRepository.getCategoriesByType(platformId, CategoryType.complaint_title);
    const complaintTopics = await this.categoryRepository.getCategoriesByType(platformId, CategoryType.complaint_group_topic);
    const complaintLevels = await this.categoryRepository.getForTemplate(platformId, CategoryType.complaint_level);
    const complaintStatuses = await this.categoryRepository.getForTemplate(platformId, CategoryType.complaint_status);
    const complaintContactSources = await this.categoryRepository.getForTemplate(platformId, CategoryType.complaint_contact_source);
    const branches = await this.categoryRepository.getForTemplate(platformId, CategoryType.branch);
    const departments = await this.categoryRepository.getForTemplate(platformId, CategoryType.department);
    const complaintScopes = await this.categoryRepository.getForTemplate(platformId, CategoryType.complaint_scope);

    const modifiedComplaints = complaints.map((complaint) => ({
      ...complaint,
      phoneCustomer: complaint.customerPhone,
      customerPhone: undefined,
    }));

    return {
      complaints: modifiedComplaints,
      complaintTitles,
      complaintTopics,
      complaintLevels,
      complaintStatuses,
      complaintContactSources,
      complaintScopes,
      branches,
      departments,
      complaintGroupTopics,
    };
  }

  async import(platformId: number, data: ImportComplaintParams[]) {
    const successData = [];
    const errorData = [];

    const customerIds = [];
    const staffIds = [];
    const processorIds = [];

    data.forEach((item) => {
      if (!customerIds.includes(item.customerId)) {
        customerIds.push(item.customerId);
      }
      if (!staffIds.includes(item.staffId)) {
        staffIds.push(item.staffId);
      }
      if (!staffIds.includes(item.creatorId)) {
        staffIds.push(item.creatorId);
      }
      if (!processorIds.includes(item.processorId)) {
        processorIds.push(item.processorId);
      }
    });

    const findCustomersByIdsBody = new FindCustomersByIdsRequest({
      platformId,
      customerIds,
    });
    const findCustomersByIds = this.customerClient.findCustomersByIds(findCustomersByIdsBody);
    const { customers } = new FindCustomersByIdsResponse(await firstValueFrom(findCustomersByIds));

    const findStaffByIdRequest = new FindStaffByIdRequest({
      platformId,
      staffIds,
    });
    const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
    const { staffs } = new FindStaffByIdResponse(await firstValueFrom(findStaffById));

    const findProcessorByIdRequest = new FindStaffByIdRequest({
      platformId,
      staffIds: processorIds,
    });
    const findProcessorById = this.authGrpcClient.findStaffById(findProcessorByIdRequest);
    const { staffs: processors } = new FindStaffByIdResponse(await firstValueFrom(findProcessorById));

    // eslint-disable-next-line no-restricted-syntax
    for await (const item of data) {
      try {
        let type;

        const customer = customers.find((cus) => cus.id === item.customerId);
        if (!customer) {
          throw new BaseException(Errors.COMPLAINT.CUSTOMER_NOT_FOUND);
        }

        let staff;
        if (item.staffId) {
          staff = staffs.find((s) => s.staffId === item.staffId);
          if (!staff) {
            throw new BaseException(Errors.COMPLAINT.STAFF_NOT_FOUND);
          }
        }

        let processor;
        if (item.processorId) {
          processor = processors.find((p) => p.staffId === item.processorId);
          if (!processor) {
            throw new BaseException(Errors.COMPLAINT.STAFF_NOT_FOUND);
          }
        }

        let creator;
        if (item.creatorId) {
          creator = staffs.find((s) => s.staffId === item.creatorId);
          if (!creator) {
            throw new BaseException(Errors.COMPLAINT.STAFF_NOT_FOUND);
          }
        }

        if (item.type === 'Khiếu nại') {
          type = 'COMPLAINT';
        } else if (item.type === 'Hỗ trợ') {
          type = 'SUPPORT';
        }

        if (!type) {
          throw new BaseException(Errors.COMPLAINT.TYPE_NOT_FOUND);
        }

        if (typeof item?.rating === 'number') {
          if (item.rating > 5 || item.rating < 0) {
            throw new BaseException(Errors.COMPLAINT.RATING_INVALID);
          }
        }

        if (item.statusId) {
          const statusExists = await this.categoryRepository.checkCategoriesExistence([item.statusId], platformId, CategoryType.complaint_status);
          if (!statusExists) {
            throw new BaseException(Errors.COMPLAINT.STATUS_NOT_FOUND);
          }
        }

        if (item.contactSourceId) {
          const contactSourceExists = await this.categoryRepository.checkCategoriesExistence([item.contactSourceId], platformId, CategoryType.complaint_contact_source);
          if (!contactSourceExists) {
            throw new BaseException(Errors.COMPLAINT.CONTACT_SOURCE_NOT_FOUND);
          }
        }

        if (!item.branchId) {
          throw new BaseException(Errors.COMPLAINT.BRANCH_NOT_FOUND);
        }
        const branchExists = await this.categoryRepository.checkCategoriesExistence([item.branchId], platformId, CategoryType.branch);
        if (!branchExists) {
          throw new BaseException(Errors.COMPLAINT.BRANCH_NOT_FOUND);
        }

        if (item.departmentId) {
          const departmentExists = await this.categoryRepository.checkCategoriesExistence([item.departmentId], platformId, CategoryType.department);
          if (!departmentExists) {
            throw new BaseException(Errors.COMPLAINT.DEPARTMENT_NOT_FOUND);
          }
        }

        if (item.scopeId) {
          const scopeExists = await this.categoryRepository.checkCategoriesExistence([item.scopeId], platformId, CategoryType.complaint_scope);
          if (!scopeExists) {
            throw new BaseException(Errors.COMPLAINT.SCOPE_NOT_FOUND);
          }
        }

        const newData = {
          platformId,
          type,
          rating: item.rating,
          branchId: item.branchId,
          titleId: item.titleId,
          levelId: item.levelId,
          statusId: item.statusId,
          contactSourceId: item.contactSourceId,
          scopeId: item.scopeId,
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          departmentId: item.departmentId,
          groupTopicId: item.groupTopicId,
          staffId: staff ? staff?.staffId : null,
          staffName: staff ? staff?.staffName : null,
          staffTitleId: staff ? staff?.staffTitleId : null,
          processorId: processor ? processor.staffId : null,
          processorName: processor ? processor.staffName : null,
          processorTitleId: processor ? processor.staffTitleId : null,
          processedAt: processor ? new Date() : null,
          solution: item.solution,
          issue: item.issue,
          creatorId: creator ? creator.staffId : null,
          creatorName: creator ? creator.staffName : null,
          creatorTitleId: creator ? creator.staffTitleId : null,
          complaintDate: parseToISODate(item.complaintDate || new Date().toISOString()),
          createdAt: new Date(),
          visitId: item.visitId,
        };

        const successComplaint = await this.complaintRepository.createComplaint(
          newData,
          item?.images?.filter((url) => url.trim() !== '')?.map((url) => ({ url, platformId })) ?? [],
          item.topicIds?.map((topicId) => ({ topicId, platformId })) ?? [],
        );
        successData.push(successComplaint);
      } catch (error) {
        errorData.push({
          ...item,
          errorMessage: error?.response?.message,
        });
      }
    }

    return { successData, errorData };
  }

  async deleteComplaintById(platformId: number, id: number) {
    return this.complaintRepository.deleteComplaintById(platformId, id);
  }

  async getComplaintById(platformId: number, id: number) {
    return this.complaintRepository.findOneById(platformId, id);
  }

  async countTypeComplaint(platformId: number, customerId: number, filter: FilterComplaintParams) {
    return this.complaintRepository.count(
      platformId,
      {
        ...filter,
        customerIds: [customerId],
        type: ComplaintType.COMPLAINT,
      },
    );
  }

  async createComplaintForLongWait(
    platformId: number,
    customerId: number,
    branchId: number,
    titleName: string,
    groupTopicName: string,
    topicName: string,
    issue: string,
    visitId: number,
  ) {
    const title = await this.categoryRepository.getCategoryByName(titleName, platformId, CategoryType.complaint_title);
    if (!title) {
      throw new BaseException(Errors.COMPLAINT.TITLE_NOT_FOUND);
    }

    const groupTopic = await this.categoryRepository.getCategoryByName(groupTopicName, platformId, CategoryType.complaint_group_topic);
    if (!groupTopic) {
      throw new BaseException(Errors.COMPLAINT.GROUP_TOPIC_NOT_FOUND);
    }

    const topic = await this.categoryRepository.getCategoryByName(topicName, platformId, CategoryType.complaint_topic);
    if (!topic) {
      throw new BaseException(Errors.COMPLAINT.TOPIC_NOT_FOUND);
    }

    const findCustomerByIdBody = new FindCustomerByIdRequest(
      {
        platformId,
        customerId,
      },
    );
    const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);
    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(findCustomerById),
    );
    if (!customer) {
      throw new BaseException(Errors.CLINIC.CUSTOMER_NOT_FOUND);
    }

    // Check visit exists
    if (visitId) {
      const findVisitByIdRequest = new GetVisitByIdRequest({
        platformId,
        id: visitId,
      });
      const findVisitById = this.clinicClient.getVisitById(findVisitByIdRequest);
      const visit = new GetVisitByIdResponse(await firstValueFrom(findVisitById));
      if (!visit) {
        throw new BaseException(Errors.COMPLAINT.VISIT_NOT_FOUND);
      }

      if (visit.customerId !== customer.id) {
        throw new BaseException(Errors.COMPLAINT.CUSTOMER_NOT_MATCH_VISIT);
      }
    }

    const levelDefault = await this.categoryRepository.getCategoryByName(this.DEFAULT_LEVEL_NAME, platformId, CategoryType.complaint_level);

    const statusDefault = await this.categoryRepository.getCategoryByName(this.DEFAULT_STATUS_NAME, platformId, CategoryType.complaint_status);

    const complaint = await this.complaintRepository.createComplaint(
      {
        type: ComplaintType.COMPLAINT,
        customerName: customer.name,
        customerPhone: customer.phone,
        platformId,
        customerId,
        branchId,
        titleId: title.id,
        groupTopicId: groupTopic.id,
        issue,
        visitId,
        levelId: levelDefault?.id,
        statusId: statusDefault?.id,
        complaintDate: new Date(),
      },
      [],
      [{ topicId: topic.id, platformId }],
    );

    return complaint.id;
  }

  async getListComplaintByVisitIds(platformId: number, visitIds: number[]) {
    return this.complaintRepository.getListComplaintByVisitIds(platformId, visitIds);
  }
}
