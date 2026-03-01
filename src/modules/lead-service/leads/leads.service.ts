import moment from 'moment';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { FindStaffByIdRequest, FindStaffByIdResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import {
  CreateCustomerRequest, CreateCustomerResponse, FindCustomerByPhoneRequest, FindCustomerByPhoneResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { makePaginationResponse } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { mapKeys } from '@n-utils/map-key.util';
import { EXPORT_LEADS_MAPPING } from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { CategoryType, LeadServiceLead, Prisma } from '@prisma/client';
import { CampaignsRepository } from '../campaigns/campaign.repository';
import { EvaluationMetricsRepository } from '../evaluation-metrics/evaluation-metric.repository';
import { LeadTypesRepository } from '../lead-types/lead-type.repository';
import { StatusRepository } from '../statuses/status.repository';
import { StatusService } from '../statuses/status.service';
import { CreateLeadDto } from './dtos/create-lead.dto';
import { FilterLeadDto } from './dtos/filter-lead.dto';
import { UpdateLeadOnEvaluationMetricIndicatorDto } from './dtos/update-lead-indicator.dto';
import { UpdateLeadDto } from './dtos/update-lead.dto';
import { LeadRepository } from './leads.repository';
import { ChecklistRepository } from '../checklist/checklist.repository';
import { UpdateLeadOnChecklistItemDto } from './dtos/update-lead-checklist-itemdto';
import { UpdateLeadOnAcneAssessmentDto } from './dtos/update-lead-acne-assessment';
import { UpdateLeadOnReadinessAssessmentDto } from './dtos/update-lead-readiness-assessment';
import { UpdateLeadAcneTypeDto } from './dtos/update-lead-acne-type.dto';
import { UpdateLeadSkinTypeDto } from './dtos/update-lead-skin-type.dto';
import { LesionsRepository } from '../lesions/lesion.repository';
import { AcneLocationsRepository } from '../acne-locations/acne-location.repository';
import { AcneAssessmentRepository } from '../acne-assessments/acne-assessment.repository';
import { AcneLevelsRepository } from '../acne-levels/acne-level.repository';
import { ReadinessAssessmentRepository } from '../readiness-assessments/readiness-assessment.repository';
import { ReadinessLevelsRepository } from '../readiness-levels/readiness-level.repository';
import { ReadinessStagesRepository } from '../readiness-stages/readiness-stage.repository';
import { ReadinessCriteriasRepository } from '../readiness-criteria/readiness-criteria.repository';
import { CategoryRepository } from '../categories/categories.repository';

@Injectable()
export class LeadService implements OnModuleInit {
  protected customerClient;

  protected authClient;

  constructor(
    private readonly leadRepository: LeadRepository,
    private readonly statusRepository: StatusRepository,
    private readonly statusService: StatusService,
    private readonly campaignRepository: CampaignsRepository,
    private readonly evaluationMetricRepository: EvaluationMetricsRepository,
    private readonly leadTypesRepository: LeadTypesRepository,
    private readonly checklistRepository: ChecklistRepository,
    private readonly prismaService: PrismaService,
    private readonly acneLocationsRepository: AcneLocationsRepository,
    private readonly lesionsRepository: LesionsRepository,
    private readonly acneAssessmentRepository: AcneAssessmentRepository,
    private readonly acneLevelsRepository: AcneLevelsRepository,
    private readonly readinessAssessmentRepository: ReadinessAssessmentRepository,
    private readonly readinessLevelsRepository: ReadinessLevelsRepository,
    private readonly readinessStagesRepository: ReadinessStagesRepository,
    private readonly readinessCriteriasRepository: ReadinessCriteriasRepository,
    private readonly categoryRepository: CategoryRepository,
    @Inject('CUSTOMER_GRPC_SERVICE') protected readonly customerGrpc: ClientGrpc,
    @Inject('AUTH_GRPC_SERVICE') protected readonly authGrpc: ClientGrpc,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  onModuleInit() {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.authClient = this.authGrpc.getService('AuthServices');
  }

  async findAll(platformId: number, filter: FilterLeadDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.leadRepository.findAll(platformId, filter);
    const { count } = await this.leadRepository.count(platformId, filter);

    const mappedData = data.map((lead: any) => {
      const issueOfInterestIds = (lead.issueOfInterests || []).map((item: any) => item.categoryId);
      const { issueOfInterests, ...rest } = lead;
      return {
        ...rest,
        issueOfInterestIds,
      };
    });

    return makePaginationResponse(mappedData, page, pageSize, Number(count));
  }

  async export(platformId: number, filter: FilterLeadDto, limit: number, offset: number) {
    const leads = await this.leadRepository.export(platformId, filter, limit, offset);
    const formatData = leads.map((lead) => ({
      customerId: lead.customerId,
      name: lead.name,
      leadId: lead.id,
      leadCategoryName: lead.leadCategoryName || '',
      point: lead.point,
      typeName: lead.typeName || 'Không xác định',
      campaignCode: lead.campaignCode || '',
      campaignName: lead.campaignName || '',
      // channelName: lead.channel || '',
      contactChannelName: lead.contactChannelName || '',
      issueOfInterestNames: lead.issueOfInterests?.map((item: { name: string }) => item.name).join(', ') || '',
      sourcePageName: lead.sourcePageName || '',
      statusName: lead.statusName,
      note: lead.note?.note || '',
      staffAssignmentName: lead.staffAssignmentName,
      followUpAt: lead.followUpAt ? moment(lead.followUpAt).tz(TIMEZONE_VN).format('HH:mm DD/MM/YYYY') : '',
      createdAt: lead.createdAt ? moment(lead.createdAt).tz(TIMEZONE_VN).format('HH:mm DD/MM/YYYY') : '',
      creatorName: lead.creatorName,
      acneLevelName: lead.acneLevelName || 'Chưa xác định',
      chatLink: lead.facebook || lead.zalo || '',
    }));

    const mappedData = formatData.map((one) => mapKeys(one, EXPORT_LEADS_MAPPING));

    return mappedData;
  }

  private async ensureCategory(id: number, expectedType: CategoryType) {
    const category = await this.categoryRepository.getCategoryById(id);
    if (!category || category.categoryType !== expectedType) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }
    return category;
  }

  private async upsertIssueOfInterest(platformId: number, leadId: number, issueIds?: number[]) {
    if (!issueIds) return;
    await this.txHost.tx.leadServiceLeadOnIssueOfInterest.deleteMany({
      where: { platformId, leadId },
    });
    if (!issueIds.length) return;
    const uniqueIds = [...new Set(issueIds)];
    const data = await Promise.all(uniqueIds.map(async (id) => {
      await this.ensureCategory(id, CategoryType.lead_issue_of_interest);
      return {
        platformId,
        leadId,
        categoryId: id,
        isActive: true,
      };
    }));
    await this.txHost.tx.leadServiceLeadOnIssueOfInterest.createMany({ data });
  }

  private async upsertLeadOnAcneType(platformId: number, leadId: number, acneTypeIds: number[]) {
    await this.txHost.tx.leadServiceLeadOnAcneType.deleteMany({
      where: { platformId, leadId },
    });
    if (!acneTypeIds.length) return [];
    const uniqueIds = [...new Set(acneTypeIds)];
    const data = await Promise.all(uniqueIds.map(async (id) => {
      await this.ensureCategory(id, CategoryType.lead_acne_type);
      return {
        platformId,
        leadId,
        categoryId: id,
        isActive: true,
      };
    }));
    await this.txHost.tx.leadServiceLeadOnAcneType.createMany({ data });
    return uniqueIds;
  }

  private async upsertLeadOnSkinType(platformId: number, leadId: number, skinTypeIds: number[]) {
    await this.txHost.tx.leadServiceLeadOnSkinType.deleteMany({
      where: { platformId, leadId },
    });
    if (!skinTypeIds.length) return [];
    const uniqueIds = [...new Set(skinTypeIds)];
    const data = await Promise.all(uniqueIds.map(async (id) => {
      await this.ensureCategory(id, CategoryType.lead_skin_type);
      return {
        platformId,
        leadId,
        categoryId: id,
        isActive: true,
      };
    }));
    await this.txHost.tx.leadServiceLeadOnSkinType.createMany({ data });
    return uniqueIds;
  }

  async create(creatorUser: GetUserDto, data: CreateLeadDto) {
    const {
      id: loggedInUserId,
      name: loggedInUserName,
      platformId,
      titleIds: loggedInUserTitleIds,
      phone: loggedInUserPhone,
    } = creatorUser;

    const {
      leadCategoryId,
      sourcePageId,
      issueOfInterestIds,
      creatorId: dataCreatorId,
      ...rest
    } = data;
    const leadPayload: Record<string, any> = { ...rest };

    // Determine creator: use data if provided, otherwise use logged-in user
    let creatorId: number;
    let creatorName: string;
    let creatorTitleIds: number[];
    let creatorPhone: string;

    if (dataCreatorId) {
      // Validate creator staff exists
      const findStaffByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [dataCreatorId],
      });
      const findStaffById = this.authClient.findStaffById(findStaffByIdRequest);
      const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
      const creatorStaff = result.staffs[0];

      if (!creatorStaff) {
        throw new BaseException(Errors.LEAD.STAFF_NOT_FOUND);
      }

      creatorId = dataCreatorId;
      creatorName = creatorStaff.staffName;
      // Fallback to logged-in user's titleIds and phone if not available in staff response
      creatorTitleIds = loggedInUserTitleIds || [];
      creatorPhone = loggedInUserPhone || '';
    } else {
      creatorId = loggedInUserId;
      creatorName = loggedInUserName;
      creatorTitleIds = loggedInUserTitleIds || [];
      creatorPhone = loggedInUserPhone || '';
    }

    if (rest.phone && rest.phone.trim() !== '') {
      const findCustomerByPhoneBody = new FindCustomerByPhoneRequest(
        {
          platformId,
          customerPhone: data.phone,
        },
      );

      const findCustomerByPhone = this.customerClient.findCustomerByPhone(findCustomerByPhoneBody);

      const customer = new FindCustomerByPhoneResponse(
        await firstValueFrom(findCustomerByPhone),
      );

      if (customer && customer.id && customer.id !== 0) {
        rest.customerId = customer.id;
      } else {
        const createCustomerBody = new CreateCustomerRequest(
          {
            platformId,
            name: rest.name,
            phone: rest.phone,
            creatorId,
            creatorName,
            creatorPhone,
            creatorTitleIds,
          },
        );

        const createCustomer = this.customerClient.createCustomer(createCustomerBody);

        const customerCreated = new CreateCustomerResponse(
          await firstValueFrom(createCustomer),
        );

        if (!customerCreated) {
          throw new BaseException(Errors.LEAD.CUSTOMER_NOT_FOUND);
        }

        rest.customerId = customerCreated.customerId;
      }
    }

    let lastLead: LeadServiceLead | null = null;
    if (rest.customerId) {
      lastLead = await this.leadRepository.getLastByCustomerId(rest.customerId);
      if (lastLead) rest.index = lastLead.index + 1;
    }

    if (rest.staffAssignmentId) {
      const findStaffByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [rest.staffAssignmentId],
      });
      const findStaffById = this.authClient.findStaffById(findStaffByIdRequest);
      const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
      const staff = result.staffs[0];

      if (!staff) {
        throw new BaseException(Errors.LEAD.STAFF_NOT_FOUND);
      }
      rest.staffAssignmentName = staff.staffName;
    } else {
      rest.staffAssignmentId = creatorId;
      rest.staffAssignmentName = creatorName;
    }

    if (leadCategoryId) {
      await this.ensureCategory(leadCategoryId, CategoryType.lead_category);
      leadPayload.leadCategoryId = leadCategoryId;
    }

    if (sourcePageId) {
      await this.ensureCategory(sourcePageId, CategoryType.lead_source_page);
      leadPayload.sourcePageId = sourcePageId;
    }

    if (rest.campaignId) {
      const campaign = await this.campaignRepository.findById(platformId, rest.campaignId);
      if (!campaign) {
        throw new BaseException(Errors.LEAD.CAMPAIGN_NOT_FOUND);
      }
    }

    const initialStatuses = await this.statusRepository.getInitialStatuses(platformId);
    if (!initialStatuses.length) {
      throw new BaseException(Errors.LEAD.INITIAL_STATUS_NOT_FOUND);
    }

    const finalStatuses = await this.statusRepository.getFinalStatuses(platformId);
    if (finalStatuses.length > 0 && lastLead) {
      const status = finalStatuses.find((s) => s.statusId === lastLead.statusId);
      if (!status) {
        throw new BaseException(Errors.LEAD.PHONE_LEAD_ALREADY_EXISTS);
      }
    }

    // Check if zalo already exists
    if (rest.zalo && rest.zalo.trim() !== '') {
      const existingLeadWithZalo = await this.leadRepository.findByZalo(platformId, rest.zalo);
      if (existingLeadWithZalo) {
        throw new BaseException(Errors.LEAD.ZALO_EXISTED);
      }
    }

    // Check if facebook already exists
    if (rest.facebook && rest.facebook.trim() !== '') {
      const existingLeadWithFacebook = await this.leadRepository.findByFacebook(platformId, rest.facebook);
      if (existingLeadWithFacebook) {
        throw new BaseException(Errors.LEAD.FACEBOOK_EXISTED);
      }
    }

    const leadTypeDefault = await this.leadTypesRepository.findByPoint(platformId, 0);

    const leadAcneLevelDefault = await this.acneLevelsRepository.findByScore(platformId, 0);

    const finalPayload = {
      ...rest,
      ...leadPayload,
    };

    const createdLead = await this.leadRepository.create({
      platformId,
      ...finalPayload,
      customerId: rest.customerId,
      creatorId,
      creatorName,
      statusId: initialStatuses[0].statusId,
      typeId: leadTypeDefault?.id,
      acneLevelId: leadAcneLevelDefault?.id,
    });

    await this.upsertIssueOfInterest(platformId, createdLead.id, issueOfInterestIds);

    await this.statusRepository.createStaffAssignment({
      platformId,
      leadId: createdLead.id,
      statusId: initialStatuses[0].statusId,
      staffId: rest.staffAssignmentId || creatorId,
      staffName: rest.staffAssignmentName || creatorName,
      creatorId,
      creatorName,
    });

    return createdLead;
  }

  async update(user: GetUserDto, id: number, data: UpdateLeadDto) {
    const {
      platformId,
      id: loggedInUserId,
      name: loggedInUserName,
      titleIds: loggedInUserTitleIds,
      phone: loggedInUserPhone,
    } = user;

    const leadExists = await this.leadRepository.findById(platformId, id);

    if (!leadExists) {
      throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
    }

    // Determine creator: if provided in data, validate and update lead record; otherwise keep existing
    const { creatorId: dataCreatorId, issueOfInterestIds, ...restData } = data;
    let creatorIdForLogs: number;
    let creatorNameForLogs: string;
    let creatorTitleIds: number[];
    let creatorPhone: string;
    let creatorNameForUpdate: string | undefined;

    // For updating lead record
    if (dataCreatorId) {
      // Validate creator staff exists
      const findStaffByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds: [dataCreatorId],
      });
      const findStaffById = this.authClient.findStaffById(findStaffByIdRequest);
      const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
      const creatorStaff = result.staffs[0];

      if (!creatorStaff) {
        throw new BaseException(Errors.LEAD.STAFF_NOT_FOUND);
      }

      // Use new creator for logs/assignments
      creatorIdForLogs = dataCreatorId;
      creatorNameForLogs = creatorStaff.staffName;
      creatorNameForUpdate = creatorStaff.staffName;
      creatorTitleIds = loggedInUserTitleIds || [];
      creatorPhone = loggedInUserPhone || '';
    } else {
      // Keep existing creator, use logged-in user for logs/assignments
      creatorIdForLogs = loggedInUserId;
      creatorNameForLogs = loggedInUserName;
      creatorTitleIds = loggedInUserTitleIds || [];
      creatorPhone = loggedInUserPhone || '';
    }

    // Build updateData with creator fields if provided
    const updateData: Prisma.LeadServiceLeadUncheckedUpdateInput = {
      ...restData,
      ...(dataCreatorId && creatorNameForUpdate
        ? {
          creatorId: dataCreatorId,
          creatorName: creatorNameForUpdate,
        }
        : {}),
    };

    return this.txHost.withTransaction(async () => {
      // Check if zalo already exists (only if zalo is being updated and different from current)
      if (typeof updateData.zalo !== 'undefined' && updateData.zalo !== null && String(updateData.zalo).trim() !== '') {
        const newZalo = String(updateData.zalo).trim();
        const currentZalo = leadExists.zalo ? String(leadExists.zalo).trim() : '';
        if (newZalo !== currentZalo) {
          const existingLeadWithZalo = await this.leadRepository.findByZalo(platformId, newZalo, id);
          if (existingLeadWithZalo) {
            throw new BaseException(Errors.LEAD.ZALO_EXISTED);
          }
        }
      }

      // Check if facebook already exists (only if facebook is being updated and different from current)
      if (typeof updateData.facebook !== 'undefined' && updateData.facebook !== null && String(updateData.facebook).trim() !== '') {
        const newFacebook = String(updateData.facebook).trim();
        const currentFacebook = leadExists.facebook ? String(leadExists.facebook).trim() : '';
        if (newFacebook !== currentFacebook) {
          const existingLeadWithFacebook = await this.leadRepository.findByFacebook(platformId, newFacebook, id);
          if (existingLeadWithFacebook) {
            throw new BaseException(Errors.LEAD.FACEBOOK_EXISTED);
          }
        }
      }

      if (updateData.statusId && updateData.statusId !== leadExists.statusId) {
        const statusExists = await this.statusRepository.findById(Number(updateData.statusId));
        if (!statusExists) {
          throw new BaseException(Errors.LEAD.STATUS_NOT_FOUND);
        }
        const allowedStatuses = await this.statusService.getStatusesForUpdate(leadExists.platformId, leadExists.statusId);
        if (!allowedStatuses.some((status) => status.id === updateData.statusId)) {
          throw new BaseException(Errors.LEAD.STATUS_NOT_ALLOWED);
        }
        await this.statusRepository.createStatusLog({
          platformId,
          leadId: id,
          fromStatusId: leadExists.statusId,
          toStatusId: Number(updateData.statusId),
          creatorId: creatorIdForLogs,
          creatorName: creatorNameForLogs,
        });

        if (!updateData.staffAssignmentId) {
          const currentStaffAssignment = await this.statusRepository.getCurrentStaffAssignment(platformId, id, leadExists.statusId);

          if (currentStaffAssignment) {
            await this.statusRepository.createStaffAssignment({
              platformId,
              leadId: id,
              statusId: Number(updateData.statusId),
              staffId: currentStaffAssignment.staffId,
              staffName: currentStaffAssignment.staffName,
              creatorId: creatorIdForLogs,
              creatorName: creatorNameForLogs,
            });
          }
        }
      }

      if (updateData.staffAssignmentId) {
        const findStaffByIdRequest = new FindStaffByIdRequest({
          platformId: leadExists.platformId,
          staffIds: [Number(updateData.staffAssignmentId)],
        });
        const findStaffById = this.authClient.findStaffById(findStaffByIdRequest);
        const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
        const staff = result.staffs[0];

        if (!staff) {
          throw new BaseException(Errors.LEAD.STAFF_NOT_FOUND);
        }
        updateData.staffAssignmentName = staff.staffName;

        const statusIdForStaffAssignment = updateData.statusId ?? leadExists.statusId;

        await this.statusRepository.deleteStaffAssignment(platformId, id, Number(statusIdForStaffAssignment));
        await this.statusRepository.createStaffAssignment({
          platformId,
          leadId: id,
          statusId: Number(statusIdForStaffAssignment),
          staffId: Number(updateData.staffAssignmentId),
          staffName: staff.staffName,
          creatorId: creatorIdForLogs,
          creatorName: creatorNameForLogs,
        });
      }

      if (updateData.phone && String(updateData.phone).trim() !== '' && !leadExists.customerId) {
        const findCustomerByPhoneBody = new FindCustomerByPhoneRequest(
          {
            platformId,
            customerPhone: String(updateData.phone),
          },
        );

        const findCustomerByPhone = this.customerClient.findCustomerByPhone(findCustomerByPhoneBody);

        const customer = new FindCustomerByPhoneResponse(
          await firstValueFrom(findCustomerByPhone),
        );

        if (customer && customer.id && customer.id !== 0) {
          updateData.customerId = customer.id;
          updateData.name = customer.name;
        } else {
          const createCustomerBody = new CreateCustomerRequest(
            {
              platformId,
              name: String(updateData.name) || leadExists.name,
              phone: String(updateData.phone),
              creatorId: creatorIdForLogs,
              creatorName: creatorNameForLogs,
              creatorPhone,
              creatorTitleIds,
            },
          );

          const createCustomer = this.customerClient.createCustomer(createCustomerBody);

          const customerCreated = new CreateCustomerResponse(
            await firstValueFrom(createCustomer),
          );

          if (!customerCreated) {
            throw new BaseException(Errors.LEAD.CUSTOMER_NOT_FOUND);
          }

          updateData.customerId = customerCreated.customerId;
        }

        const lastLead = await this.leadRepository.getLastByCustomerId(updateData.customerId);
        if (lastLead) updateData.index = lastLead.index + 1;

        const finalStatuses = await this.statusRepository.getFinalStatuses(platformId);
        if (finalStatuses.length > 0 && lastLead) {
          const status = finalStatuses.find((s) => s.statusId === lastLead.statusId);
          if (!status) {
            throw new BaseException(Errors.LEAD.PHONE_LEAD_ALREADY_EXISTS);
          }
        }
      }

      if (typeof updateData.leadCategoryId !== 'undefined') {
        if (updateData.leadCategoryId === null) {
          updateData.leadCategoryId = null;
        } else {
          await this.ensureCategory(Number(updateData.leadCategoryId), CategoryType.lead_category);
        }
      }

      if (typeof updateData.sourcePageId !== 'undefined') {
        if (updateData.sourcePageId === null) {
          updateData.sourcePageId = null;
        } else {
          await this.ensureCategory(Number(updateData.sourcePageId), CategoryType.lead_source_page);
        }
      }

      if (typeof issueOfInterestIds !== 'undefined') {
        await this.upsertIssueOfInterest(platformId, id, issueOfInterestIds || []);
      }

      return this.leadRepository.update(id, updateData);
    });
  }

  async getLead(platformId: number, leadId: number) {
    const lead = await this.leadRepository.findById(platformId, leadId, {
      status: true,
      type: true,
      indicators: true,
      loggedStatuses: true,
      checklistItems: true,
      acneLevel: true,
      acneTypes: {
        select: {
          categoryId: true,
        },
      },
      skinTypes: {
        select: {
          categoryId: true,
        },
      },
      leadServiceLeadOnIssueOfInterests: {
        select: {
          categoryId: true,
        },
      },
      staffs: {
        orderBy: {
          id: 'desc',
        },
        distinct: ['statusId'],
      },
    });
    if (!lead) {
      throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
    }
    const acneTypeIds = (lead.acneTypes || []).map((item) => item.categoryId);
    const skinTypeIds = (lead.skinTypes || []).map((item) => item.categoryId);
    const issueOfInterestIds = (lead.leadServiceLeadOnIssueOfInterests || []).map((item) => item.categoryId);
    const { acneTypes, skinTypes, leadServiceLeadOnIssueOfInterests, ...rest } = lead;
    return {
      ...rest,
      acneTypeIds,
      skinTypeIds,
      issueOfInterestIds,
    };
  }

  async updateLeadOnEvaluationMetricIndicator(platformId: number, leadId: number, data: UpdateLeadOnEvaluationMetricIndicatorDto) {
    return this.txHost.withTransaction(async () => {
      const { indicatorId, isActive } = data;

      const leadExists = (await this.leadRepository.findByIdForUpdate(platformId, leadId) ?? [])[0];

      if (!leadExists) {
        throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
      }

      const indicatorExists = await this.evaluationMetricRepository.findEvaluationMetricIndicatorById(platformId, indicatorId);

      if (!indicatorExists) {
        throw new BaseException(Errors.LEAD.EVALUATION_METRIC_INDICATOR_NOT_FOUND);
      }
      const foundIndicator = await this.leadRepository.findLeadOnEvaluationMetricIndicator(platformId, leadId, indicatorId);

      if (isActive) {
        if (foundIndicator) {
          return leadExists;
        }
        await this.leadRepository.createLeadOnEvaluationMetricIndicator({
          platformId,
          leadId,
          indicatorId,
        });
      } else {
        if (!foundIndicator) {
          return leadExists;
        }
        await this.leadRepository.deleteLeadOnEvaluationMetricIndicator(platformId, leadId, indicatorId);
      }

      const leadIn = await this.leadRepository.getAllIndicatorsByLeadId(platformId, leadId);

      const newPoint = leadIn.reduce((acc, curr) => acc + curr.indicator.point, 0);

      const leadType = await this.leadTypesRepository.findByPoint(platformId, newPoint);

      return this.leadRepository.update(leadId, { point: newPoint, typeId: leadType?.id ?? null });
    });
  }

  async updateLeadOnChecklistItem(platformId: number, leadId: number, data: UpdateLeadOnChecklistItemDto) {
    const { checklistItemId, isActive } = data;

    const leadExists = await this.leadRepository.findById(platformId, leadId);

    if (!leadExists) {
      throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
    }

    const itemExists = await this.checklistRepository.findById(platformId, checklistItemId);

    if (!itemExists) {
      throw new BaseException(Errors.LEAD.CHECKLIST_NOT_FOUND);
    }
    const foundChecklistItem = await this.leadRepository.findLeadOnChecklistItem(platformId, leadId, checklistItemId);

    if (isActive) {
      if (foundChecklistItem) {
        return null;
      }
      return this.leadRepository.createLeadOnChecklistItem({
        platformId,
        leadId,
        checklistItemId,
      });
    }
    if (!foundChecklistItem) {
      return null;
    }
    return this.leadRepository.deleteLeadOnChecklistItem(platformId, foundChecklistItem.id);
  }

  async updateLeadAcneType(user: GetUserDto, leadId: number, data: UpdateLeadAcneTypeDto) {
    const { platformId } = user;
    return this.txHost.withTransaction(async () => {
      const leadExists = await this.leadRepository.findById(platformId, leadId);
      if (!leadExists) {
        throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
      }

      const acneTypeIds = await this.upsertLeadOnAcneType(platformId, leadId, data.acneTypeIds || []);

      return {
        leadId,
        acneTypeIds,
      };
    });
  }

  async updateLeadSkinType(user: GetUserDto, leadId: number, data: UpdateLeadSkinTypeDto) {
    const { platformId } = user;
    return this.txHost.withTransaction(async () => {
      const leadExists = await this.leadRepository.findById(platformId, leadId);
      if (!leadExists) {
        throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
      }

      const skinTypeIds = await this.upsertLeadOnSkinType(platformId, leadId, data.skinTypeIds || []);

      return {
        leadId,
        skinTypeIds,
      };
    });
  }

  async batchUpdateLeadType(platformId: number) {
    const leadTypes = await this.leadTypesRepository.findAllActive(platformId);

    let page = 1;

    let hasMore = true;

    // eslint-disable-next-line no-unreachable-loop, no-constant-condition
    while (hasMore) {
      // eslint-disable-next-line @typescript-eslint/no-loop-func
      await this.txHost.withTransaction(async () => {
        const leads = (await this.leadRepository.findForUpdate(platformId, page, 1000));

        page += 1;

        if (leads.length === 0) {
          hasMore = false;
        }

        const leadWithNewTypeId = leads.map((lead) => {
          const leadType = leadTypes.find((type) => lead.point >= type.minPoint && lead.point < type.maxPoint);
          return { ...lead, typeId: leadType?.id };
        });

        const leadsGroupByTypeId = leadWithNewTypeId.reduce((acc: Record<number, number[]>, lead) => {
          if (!acc[lead.typeId]) {
            acc[lead.typeId] = [];
          }
          acc[lead.typeId].push(lead.id);
          return acc;
        }, {});

        // eslint-disable-next-line no-restricted-syntax
        for (const [typeId, ids] of Object.entries(leadsGroupByTypeId)) {
          await this.leadRepository.updateMany(ids as number[], { typeId: Number(typeId) });
        }
      });
    }
  }

  async batchUpdateAcneLevel(platformId: number) {
    const acneLevels = await this.acneLevelsRepository.findAllActive(platformId);

    let page = 1;

    let hasMore = true;

    // eslint-disable-next-line no-unreachable-loop, no-constant-condition
    while (hasMore) {
      // eslint-disable-next-line @typescript-eslint/no-loop-func
      await this.txHost.withTransaction(async () => {
        const leads = await this.leadRepository.findForUpdateAcneLevel(platformId, page, 1000);

        page += 1;

        if (leads.length === 0) {
          hasMore = false;
        }

        const leadWithNewAcneLevelId = leads.map((lead) => {
          const acneLevel = acneLevels.find((level) => {
            const score = lead.acneScore;
            return level.minScore <= score && (level.maxScore === null || level.maxScore >= score);
          });
          return { ...lead, acneLevelId: acneLevel?.id ?? null };
        });

        const leadsGroupByAcneLevelId = leadWithNewAcneLevelId.reduce((acc: Record<string, number[]>, lead) => {
          const key = lead.acneLevelId?.toString() ?? 'null';
          if (!acc[key]) {
            acc[key] = [];
          }
          acc[key].push(lead.id);
          return acc;
        }, {});

        // eslint-disable-next-line no-restricted-syntax
        for (const [acneLevelId, ids] of Object.entries(leadsGroupByAcneLevelId)) {
          await this.leadRepository.updateMany(ids as number[], { acneLevelId: acneLevelId === 'null' ? null : Number(acneLevelId) });
        }
      });
    }
  }

  async updateLeadScoresByEvaluationMetric(platformId: number, evaluationMetricId: number) {
    return this.txHost.withTransaction(async () => {
      const evaluationMetric = await this.evaluationMetricRepository.findEvaluationMetricById(platformId, evaluationMetricId);

      if (!evaluationMetric) {
        return;
      }

      const indicators = await this.prismaService.leadServiceEvaluationMetricIndicator.findMany({
        where: {
          platformId,
          metricId: evaluationMetricId,
        },
        select: {
          id: true,
        },
      });

      if (!indicators.length) {
        return;
      }

      const indicatorIds = indicators.map((ind) => ind.id);

      const affectedLeads = await this.leadRepository.findLeadsByIndicatorIds(platformId, indicatorIds);

      const uniqueLeadIds = [...new Set(affectedLeads.map((lead) => lead.leadId))];

      if (!uniqueLeadIds.length) {
        return;
      }

      const leadTypes = await this.leadTypesRepository.findAllActive(platformId);

      const batchSize = 100;
      for (let i = 0; i < uniqueLeadIds.length; i += batchSize) {
        const batch = uniqueLeadIds.slice(i, i + batchSize);

        const allLeadIndicators = await this.txHost.tx.leadServiceLeadOnEvaluationMetricIndicators.findMany({
          where: {
            platformId,
            leadId: { in: batch },
            indicator: { isActive: true, metric: { isActive: true } },
          },
          include: {
            indicator: {
              select: {
                point: true,
              },
            },
          },
        });

        const indicatorsByLeadId = allLeadIndicators.reduce((acc, item) => {
          if (!acc[item.leadId]) {
            acc[item.leadId] = [];
          }
          acc[item.leadId].push(item.indicator.point);
          return acc;
        }, {} as Record<number, number[]>);

        const updates = batch.map((leadId) => {
          const points = indicatorsByLeadId[leadId] || [];
          const newPoint = points.reduce((acc, curr) => acc + curr, 0);
          const leadType = leadTypes.find((type) => newPoint >= type.minPoint && newPoint < type.maxPoint);

          return {
            leadId,
            point: newPoint,
            typeId: leadType?.id ?? null,
          };
        });

        const leadsByType = updates.reduce((acc, update) => {
          const key = update.typeId ?? 'null';
          if (!acc[key]) {
            acc[key] = [];
          }
          acc[key].push({ leadId: update.leadId, point: update.point });
          return acc;
        }, {} as Record<string | number, Array<{ leadId: number; point: number }>>);

        await Promise.all(Object.entries(leadsByType).map(async ([typeId, leads]) => {
          const ids = leads.map((lead) => lead.leadId);
          const typeIdNum = typeId === 'null' ? null : Number(typeId);

          await this.leadRepository.updateMany(ids, {
            point: undefined,
            typeId: typeIdNum,
          });

          await Promise.all(leads.map(async (lead) => {
            await this.leadRepository.update(lead.leadId, { point: lead.point });
          }));
        }));
      }
    });
  }

  async updateLeadOnAcneAssessment(platformId: number, leadId: number, data: UpdateLeadOnAcneAssessmentDto) {
    return this.txHost.withTransaction(async () => {
      const { acneLocationId, lesionId, isActive } = data;

      const leadExists = await this.leadRepository.findById(platformId, leadId);

      if (!leadExists) {
        throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
      }

      const acneLocationExists = await this.acneLocationsRepository.findById(platformId, acneLocationId);

      if (!acneLocationExists) {
        throw new BaseException(Errors.LEAD.ACNE_LOCATION_NOT_FOUND);
      }

      const lesionExists = await this.lesionsRepository.findById(platformId, lesionId);

      if (!lesionExists) {
        throw new BaseException(Errors.LEAD.LESION_NOT_FOUND);
      }

      const acneAssessment = await this.acneAssessmentRepository.findByLeadAndLocation(platformId, leadId, acneLocationId);

      if (acneAssessment) {
        await this.acneAssessmentRepository.update(platformId, acneAssessment.id, { lesionId, isActive });
      } else {
        await this.acneAssessmentRepository.create({
          platformId,
          leadId,
          acneLocationId,
          lesionId,
          isActive,
        });
      }

      const newScore = await this.acneAssessmentRepository.calculateAcneScore(platformId, leadId);

      const acneLevel = await this.acneLevelsRepository.findByScore(platformId, newScore);

      return this.leadRepository.update(leadId, { acneScore: newScore, acneLevelId: acneLevel?.id ?? null });
    });
  }

  async updateLeadOnReadinessAssessment(platformId: number, leadId: number, data: UpdateLeadOnReadinessAssessmentDto) {
    return this.txHost.withTransaction(async () => {
      const { readinessCriteriaId, readinessLevelId, isActive } = data;

      const leadExists = await this.leadRepository.findById(platformId, leadId);

      if (!leadExists) {
        throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
      }

      const readinessCriteriaExists = await this.readinessCriteriasRepository.findById(platformId, readinessCriteriaId);

      if (!readinessCriteriaExists) {
        throw new BaseException(Errors.LEAD.READINESS_CRITERIA_NOT_FOUND);
      }

      const readinessLevelExists = await this.readinessLevelsRepository.findById(platformId, readinessLevelId);

      if (!readinessLevelExists) {
        throw new BaseException(Errors.LEAD.READINESS_LEVEL_NOT_FOUND);
      }

      const readinessAssessment = await this.readinessAssessmentRepository.findByLeadAndCriteria(platformId, leadId, readinessCriteriaId);

      if (readinessAssessment) {
        await this.readinessAssessmentRepository.update(platformId, readinessAssessment.id, { readinessLevelId, isActive });
      } else {
        await this.readinessAssessmentRepository.create({
          platformId,
          leadId,
          readinessCriteriaId,
          readinessLevelId,
          isActive,
        });
      }

      const newScore = await this.readinessAssessmentRepository.calculateReadinessScore(platformId, leadId);

      const readinessStage = await this.readinessStagesRepository.findByScore(platformId, newScore);

      return this.leadRepository.update(leadId, { readinessScore: newScore, readinessStageId: readinessStage?.id ?? null });
    });
  }

  async batchUpdateLeadsByAcneLocation(platformId: number, acneLocationId: number) {
    return this.txHost.withTransaction(async () => {
      const assessments = await this.txHost.tx.leadServiceLeadAcneAssessment.findMany({
        where: {
          platformId,
          acneLocationId,
          isActive: true,
        },
        select: {
          leadId: true,
        },
      });

      if (!assessments.length) {
        return;
      }

      const leadIds = [...new Set(assessments.map((assessment) => assessment.leadId))];
      const batchSize = 100;

      const batches = Array.from(
        { length: Math.ceil(leadIds.length / batchSize) },
        (_, i) => leadIds.slice(i * batchSize, (i + 1) * batchSize),
      );

      await Promise.all(
        batches.map(async (batch) => {
          await Promise.all(
            batch.map(async (leadId) => {
              const newScore = await this.acneAssessmentRepository.calculateAcneScore(platformId, leadId);
              const acneLevel = await this.acneLevelsRepository.findByScore(platformId, newScore);

              await this.leadRepository.update(leadId, {
                acneScore: newScore,
                acneLevelId: acneLevel?.id ?? null,
              });
            }),
          );
        }),
      );
    });
  }

  async batchUpdateLeadsByLesion(platformId: number, lesionId: number) {
    return this.txHost.withTransaction(async () => {
      const assessments = await this.txHost.tx.leadServiceLeadAcneAssessment.findMany({
        where: {
          platformId,
          lesionId,
          isActive: true,
        },
        select: {
          leadId: true,
        },
      });

      if (!assessments.length) {
        return;
      }

      const leadIds = [...new Set(assessments.map((assessment) => assessment.leadId))];
      const batchSize = 100;

      const batches = Array.from(
        { length: Math.ceil(leadIds.length / batchSize) },
        (_, i) => leadIds.slice(i * batchSize, (i + 1) * batchSize),
      );

      await Promise.all(
        batches.map(async (batch) => {
          await Promise.all(
            batch.map(async (leadId) => {
              const newScore = await this.acneAssessmentRepository.calculateAcneScore(platformId, leadId);
              const acneLevel = await this.acneLevelsRepository.findByScore(platformId, newScore);

              await this.leadRepository.update(leadId, {
                acneScore: newScore,
                acneLevelId: acneLevel?.id ?? null,
              });
            }),
          );
        }),
      );
    });
  }
}
