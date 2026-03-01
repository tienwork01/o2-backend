import { Errors } from '@n-constants';
import { COMMON_CONSTANT } from '@n-constants/common.constant';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { redisTopics } from '@n-constants/redis-topic.constant';
import { BaseException } from '@n-exceptions';
import {
  FindStaffByIdRequest, FindStaffByIdResponse,
} from '@n-protos/gen/src/protos/auth-services_pb';
import { GetAllVisitImagesByCustomerIdRequest, GetAllVisitImagesByCustomerIdResponse, UpdateCustomerStaffAssignmentRequest } from '@n-protos/gen/src/protos/clinic-services_pb';
import { makePaginationResponse, maskString } from '@n-utils/common.util';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc, ClientProxy } from '@nestjs/microservices';
import {
  AppointmentDeliveryMethod, CategoryType, NotificationType, OptionType,
} from '@prisma/client';
import { firstValueFrom } from 'rxjs';
import moment from 'moment-timezone';
import { EXPORT_CUSTOMER_MAPPING, NOTIFICATION_PREFERENCE } from '@n-constants/mapping.constant';
import { mapKeys } from '@n-utils/map-key.util';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { UpdateCreatorCustomerRequest, UpdateCreatorCustomerResponse } from '@n-protos/gen/src/protos/report-services_pb';
import { UpdateIntegratedPrescriptionCustomerInfoRequest } from '@n-protos/gen/src/protos/integration-services_pb';
import { TierRepository } from '../../product-service/tiers/tiers.repository';
import { AutocompleteOptionRepository } from '../autocomplete-options/autocomplete-option.repository';
import { CategoriesRepository } from '../categories/categories.repository';
import { NotificationPreferenceRepository } from '../notification-preferences/notification-preference.repository';
import { StaffAssignmentRepository } from '../staff-assignments/staff-assignment.repository';
import { CustomerRepository } from './customer.repository';
import { CreateCustomerParams } from './dto/create-customer.dto';
import { CreatorInfo } from './dto/creator-info.dto';
import { CustomerDataChangeEvent } from './dto/event.dto';
import { FilterCustomerParams } from './dto/filter-customer.dto';
import { UpdateCustomerParams } from './dto/update-customer.dto';
import { GuardianService } from '../guardians/guardian.service';

type CreateCustomer = Omit<CreateCustomerParams, 'images' | 'notificationPreferences'> & { tierId: number };

@Injectable()
export class CustomersService implements OnModuleInit {
  private authGrpcClient;

  private clinicGrpcClient;

  private reportGrpcClient;

  private integrationGrpcClient;

  constructor(
    private readonly customerRepository: CustomerRepository,
    private readonly tierRepository: TierRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly autocompleteOptionRepository: AutocompleteOptionRepository,
    private readonly notificationPreferenceRepository: NotificationPreferenceRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly staffAssignmentRepository: StaffAssignmentRepository,
    private readonly guardianService: GuardianService,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject(InjectTokens.CUSTOMER_SERVICE_PUBLISHER) private readonly pubClient: ClientProxy,
    @InjectQueue('report-management-job') private reportManagementQueue: Queue,
    @Inject('REPORT_GRPC_SERVICE') protected readonly reportGrpc: ClientGrpc,
    @Inject('INTEGRATION_GRPC_SERVICE') protected readonly integrationGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    this.clinicGrpcClient = this.clinicGrpc.getService('ClinicServices');
    this.reportGrpcClient = this.reportGrpc.getService('ReportServices');
    this.integrationGrpcClient = this.integrationGrpc.getService('IntegrationServices');
  }

  async findCustomers(platformId: number, filter: FilterCustomerParams) {
    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE } = filter;

    if (
      !filter.search &&
      !filter.groupIds &&
      !filter.tierIds &&
      !filter.staffIds &&
      !filter.creatorIds &&
      !filter.from &&
      !filter.to &&
      !filter.contactChannelIds
    ) {
      return makePaginationResponse([], page, pageSize, 0);
    }

    if (filter.search && filter.search.length < COMMON_CONSTANT.MIN_SEARCH_LENGTH) {
      return makePaginationResponse([], page, pageSize, 0);
    }

    const [total, data] = await this.customerRepository.findCustomers(
      platformId,
      filter,
    );

    if (filter.isClinic) {
      return makePaginationResponse(data, page, pageSize, total);
    }
    const totalCustomer = data.map((customer) => ({
      ...customer,
      phone: maskString('*', 3, customer.phone, 3),
    }));
    return makePaginationResponse(totalCustomer, page, pageSize, total);
  }

  async findCustomer(platformId: number, customerId: number) {
    const { staffAssignments, referrerCustomer, ...customer } = await this.customerRepository.findOne(platformId, customerId);
    return {
      ...customer,
      phone: maskString('*', 3, customer.phone, 3),
      referrerCustomer: referrerCustomer ? {
        ...referrerCustomer,
        phone: maskString('*', 3, referrerCustomer.phone, 3),
      } : null,
      staffs: staffAssignments?.map((staff) => ({
        ...staff,
        staffPhone: maskString('*', 3, staff.staffPhone, 3),
      })),
    };
  }

  // PRIVATE
  async findCustomerWithFullPhone(platformId: number, customerId: number) {
    return this.customerRepository.findOne(platformId, customerId);
  }

  async findCustomerPhone(platformId: number, customerId: number) {
    const customer = await this.customerRepository.findOne(platformId, customerId);

    return {
      fullPhone: customer.phone,
      id: customer.id,
      name: customer.name,
      birth: customer.birth,
      email: customer.email,
    };
  }

  async findCustomerByPhone(platformId: number, customerPhone: string) {
    const customer = await this.customerRepository.findByPhone(platformId, customerPhone);

    return customer;
  }

  async findCustomerByOldId(platformId: number, customerOldId: number) {
    const customer = await this.customerRepository.findCustomerByOldId(platformId, customerOldId);

    return customer;
  }

  async createCustomer(platformId: number, data: CreateCustomerParams, creatorInfo: CreatorInfo) {
    const {
      id, oldId, images, notificationPreferences, staffIds, guardianName, guardianPhone, guardianAddress, ...rest
    } = data;

    let oldIdCustomer = null;

    if (id) {
      const foundCustomer = await this.customerRepository.getCustomerById(id);
      if (foundCustomer) throw new BaseException(Errors.CUSTOMER.CUSTOMER_EXISTED);

      const foundCustomerByOldId = await this.customerRepository.findCustomerByOldId(platformId, id);
      if (foundCustomerByOldId) throw new BaseException(Errors.CUSTOMER.CUSTOMER_OLD_ID_EXISTED);

      oldIdCustomer = id;
    }

    if (oldId) {
      const foundCustomer = await this.customerRepository.findCustomerByOldId(platformId, oldId);
      if (foundCustomer) throw new BaseException(Errors.CUSTOMER.CUSTOMER_OLD_ID_EXISTED);

      oldIdCustomer = oldId;
    }

    if (!creatorInfo.creatorTitleIds) {
      throw new BaseException(Errors.CUSTOMER.STAFF_TITLE_NOT_FOUND);
    }

    const tier = await this.tierRepository.findDefault(platformId);
    if (!tier) {
      throw new BaseException(Errors.TIER.TIER_NOT_FOUND);
    }

    const newDataCustomer: CreateCustomer = {
      ...rest,
      ...(!!id && {
        id,
      }),
      ...(!!oldIdCustomer && {
        oldId: oldIdCustomer,
      }),
      tierId: tier.id,
      creatorId: creatorInfo.creatorId,
      creatorName: creatorInfo.creatorName,
      creatorTitleId: creatorInfo.creatorTitleIds[0],
    };

    const customer = await this.customerRepository.checkUniquePhone(platformId, newDataCustomer.phone);
    if (customer) {
      throw new BaseException(Errors.CUSTOMER.PHONE_EXISTED);
    }

    const existGroup = await this.categoriesRepository.checkCategoriesExistence([newDataCustomer.groupId], platformId);
    if (!existGroup) {
      throw new BaseException(Errors.GROUP.GROUP_NOT_FOUND);
    }

    // Check if autocomplete options exist
    if (newDataCustomer.contactChannelId) {
      await this.checkAutocompleteOptionExists(platformId, newDataCustomer.contactChannelId, OptionType.CONTACT_CHANNEL);
    }
    if (newDataCustomer.companySourceId) {
      await this.checkAutocompleteOptionExists(platformId, newDataCustomer.companySourceId, OptionType.COMPANY_SOURCE);
    }
    if (newDataCustomer.tiktokerId) {
      await this.checkAutocompleteOptionExists(platformId, newDataCustomer.tiktokerId, OptionType.TIKTOKER);
    }

    let staffs = [];
    if (staffIds?.length) {
      const findStaffByIdRequest = new FindStaffByIdRequest({
        platformId,
        staffIds,
      });
      const findCustomerById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
      const result = new FindStaffByIdResponse(await firstValueFrom(findCustomerById));
      staffs = result.staffs;
      if (!staffs || staffIds.length === 0) {
        throw new BaseException(Errors.CUSTOMER.STAFF_NOT_FOUND);
      }
    }

    const createdCustomer = await this.txHost.withTransaction(async () => {
      const newCustomer = await this.customerRepository.createCustomer(
        platformId,
        newDataCustomer,
        images?.map((url) => ({ url, platformId })) ?? [],
      );

      // Create notification preferences
      if (notificationPreferences && notificationPreferences.length > 0) {
        await this.createNotificationPreferences(platformId, newCustomer.id, notificationPreferences);
      } else {
        await this.createNotificationPreferences(platformId, newCustomer.id, [NotificationType.EMAIL, NotificationType.INTERNAL_APP, NotificationType.SMS]);
      }

      if (staffs.length) {
        await this.staffAssignmentRepository.create(
          staffs.map((staff) => ({
            staffId: staff.staffId,
            staffName: staff.staffName,
            staffPhone: staff.staffPhone,
            staffTitleId: staff.staffTitleId,
            customerId: newCustomer.id,
            platformId,
          })),
        );
      }

      return newCustomer;
    });

    if (guardianName || guardianPhone || guardianAddress) {
      await this.guardianService.create(createdCustomer.id, {
        guardianName,
        guardianPhone,
        guardianAddress,
      });
    }

    this.pubClient.emit<string, CustomerDataChangeEvent>(redisTopics.CHANGE_CUSTOMER, {
      type: 'CREATE',
      data: {
        id: createdCustomer.id,
        name: createdCustomer.name,
        phone: createdCustomer.phone,
        groupId: createdCustomer.groupId,
        avatarUrl: createdCustomer.avatarUrl,
        email: createdCustomer.email,
        studentDueDate: createdCustomer.studentDueDate,
        identificationNumber: createdCustomer.identificationNumber,
        address: createdCustomer.address,
        isActive: createdCustomer.isActive,
        birth: createdCustomer.birth,
        district: createdCustomer.district,
        province: createdCustomer.province,
        sex: createdCustomer.sex,
        ward: createdCustomer.ward,
        healthId: createdCustomer.healthId,
      },
      eventTimestamp: new Date(),
    });

    return { ...createdCustomer, phone: maskString('*', 3, createdCustomer.phone, 3) };
  }

  async updateCustomerById(
    platformId: number,
    id: number,
    data: UpdateCustomerParams,
  ) {
    const {
      phone, email, groupId, staffIds, images, notificationPreferences, guardianName, guardianPhone, guardianAddress, ...rest
    } = data;

    const newDataCustomer: any = {
      ...rest,
    };

    const getUserById = await this.customerRepository.getCustomerById(id);

    if (rest.id && rest.id !== getUserById.id) {
      const foundCustomer = await this.customerRepository.getCustomerById(rest.id);
      if (foundCustomer) throw new BaseException(Errors.CUSTOMER.CUSTOMER_OLD_ID_EXISTED);
    }

    if (phone && getUserById.phone !== phone) {
      const customer = await this.customerRepository.checkUniquePhone(platformId, phone);
      if (customer) {
        throw new BaseException(Errors.CUSTOMER.PHONE_EXISTED);
      }
      newDataCustomer.phone = phone;
    }

    if (email && getUserById.email !== email) {
      await this.customerRepository.checkUniqueEmail(platformId, email);
      newDataCustomer.email = email;
    }

    if (typeof groupId !== 'undefined') {
      const existGroup = await this.categoriesRepository.checkCategoriesExistence([groupId], platformId);
      if (!existGroup) {
        throw new BaseException(Errors.GROUP.GROUP_NOT_FOUND);
      }
      newDataCustomer.groupId = groupId;
    }

    // Check if autocomplete options exist
    if (newDataCustomer.contactChannelId && newDataCustomer.contactChannelId !== getUserById.contactChannelId) {
      await this.checkAutocompleteOptionExists(platformId, newDataCustomer.contactChannelId, 'CONTACT_CHANNEL');
    }
    if (newDataCustomer.companySourceId && newDataCustomer.companySourceId !== getUserById.companySourceId) {
      await this.checkAutocompleteOptionExists(platformId, newDataCustomer.companySourceId, 'COMPANY_SOURCE');
    }
    if (newDataCustomer.tiktokerId && newDataCustomer.tiktokerId !== getUserById.tiktokerId) {
      await this.checkAutocompleteOptionExists(platformId, newDataCustomer.tiktokerId, 'TIKTOKER');
    }

    let staffsToAssign = [];
    let currentStaffAssignments = [];

    if (staffIds !== undefined) {
      // Lấy danh sách staff assignment hiện tại
      currentStaffAssignments = await this.staffAssignmentRepository.findByCustomerId(platformId, id);

      if (staffIds.length > 0) {
        const findCustomerByIdRequest = new FindStaffByIdRequest({
          platformId,
          staffIds,
        });
        const findCustomerById = this.authGrpcClient.findStaffById(findCustomerByIdRequest);
        const result = new FindStaffByIdResponse(await firstValueFrom(findCustomerById));
        staffsToAssign = result.staffs;
        if (!staffsToAssign || staffsToAssign.length === 0) {
          throw new BaseException(Errors.CUSTOMER.STAFF_NOT_FOUND);
        }
      }
    }

    const updatedCustomer = await this.txHost.withTransaction(async () => {
      const newCustomer = await this.customerRepository.updateCustomerById(
        platformId,
        id,
        newDataCustomer,
        images,
      );

      // Update notification preferences
      if (notificationPreferences) {
        await this.updateNotificationPreferences(platformId, id, notificationPreferences);
      }

      if (staffIds !== undefined) {
        // Xác định staff assignments cần xóa
        const staffIdsToRemove = currentStaffAssignments
          .filter((assignment) => !staffIds.includes(assignment.staffId))
          .map((assignment) => assignment.staffId);

        // Xóa các staff assignments không còn trong danh sách mới
        if (staffIdsToRemove.length > 0) {
          await this.staffAssignmentRepository.deleteByStaffIds(platformId, id, staffIdsToRemove);
        }

        // Xác định và tạo các staff assignments mới
        const existingStaffIds = currentStaffAssignments.map((assignment) => assignment.staffId);

        // Lấy danh sách staff assignment đã từng tồn tại
        const onceExistedStaffs = await this.staffAssignmentRepository.findExistedByCustomerId(platformId, id);

        let newStaffAssignments = staffsToAssign
          .filter((staff) => !existingStaffIds.includes(staff.staffId))
          .map((staff) => ({
            staffId: staff.staffId,
            staffName: staff.staffName,
            staffPhone: staff.staffPhone,
            staffTitleId: staff.staffTitleId,
            customerId: id,
            platformId,
          }));

        // Lấy danh sách staff assignment cần enable lại
        const needEnableStaffs = onceExistedStaffs.filter((staff) => newStaffAssignments.map((newStaff) => newStaff.staffId).includes(staff.staffId)).map((staff) => ({
          staffId: staff.staffId,
          staffName: staff.staffName,
          staffPhone: staff.staffPhone,
          staffTitleId: staff.staffTitleId,
          customerId: id,
          platformId,
        }));

        // Lấy danh sách staff assignment cần tạo mới
        newStaffAssignments = newStaffAssignments.filter((staff) => !needEnableStaffs.map((needEnableStaff) => needEnableStaff.staffId).includes(staff.staffId));

        if (needEnableStaffs.length > 0) {
          await this.staffAssignmentRepository.enableExistedStaffs(needEnableStaffs);
        }

        if (newStaffAssignments.length > 0) {
          await this.staffAssignmentRepository.create(newStaffAssignments);
        }
      }

      return newCustomer;
    });

    await this.guardianService.update(updatedCustomer.id, {
      guardianName,
      guardianPhone,
      guardianAddress,
    });

    this.pubClient.emit<string, CustomerDataChangeEvent>(redisTopics.CHANGE_CUSTOMER, {
      type: 'UPDATE',
      data: {
        id: updatedCustomer.id,
        name: updatedCustomer.name,
        phone: updatedCustomer.phone,
        groupId: updatedCustomer.groupId,
        avatarUrl: updatedCustomer.avatarUrl,
        email: updatedCustomer.email,
        studentDueDate: updatedCustomer.studentDueDate,
        identificationNumber: updatedCustomer.identificationNumber,
        address: updatedCustomer.address,
        isActive: updatedCustomer.isActive,
        birth: updatedCustomer.birth,
        district: updatedCustomer.district,
        province: updatedCustomer.province,
        sex: updatedCustomer.sex,
        ward: updatedCustomer.ward,
        healthId: updatedCustomer.healthId,
      },
      eventTimestamp: new Date(),
    });

    if (getUserById.contactChannelId !== data.contactChannelId) {
      await this.reportManagementQueue.add('contactChannelReport', {
        startDay: getUserById.createdAt,
        endDay: getUserById.createdAt,
      });
    }

    if (getUserById.companySourceId !== data.companySourceId) {
      await this.reportManagementQueue.add('companySourceReport', {
        startDay: getUserById.createdAt,
        endDay: getUserById.createdAt,
      });
    }

    if (getUserById.creatorId !== data.creatorId) {
      await this.updateCreatorCustomer(platformId, id);
    }

    if (staffsToAssign.length > 0) {
      await this.updateVisitCustomerStaffAssignments(platformId, id, staffsToAssign);
    }

    await firstValueFrom(this.integrationGrpcClient.updateIntegratedPrescriptionCustomerInfo(new UpdateIntegratedPrescriptionCustomerInfoRequest({
      platformId,
      customerId: id,
    })));

    return { ...updatedCustomer, phone: maskString('*', 3, updatedCustomer.phone, 3) };
  }

  private async updateCreatorCustomer(platformId: number, customerId: number) {
    const updateCreatorCustomerRequest = new UpdateCreatorCustomerRequest(
      {
        platformId,
        customerId,
      },
    );

    const updateCreatorCustomerBody = await this.reportGrpcClient.updateCreatorCustomer(updateCreatorCustomerRequest);

    return new UpdateCreatorCustomerResponse(
      await firstValueFrom(updateCreatorCustomerBody),
    );
  }

  private async checkAutocompleteOptionExists(platformId: number, id: number, type: OptionType) {
    const option = await this.autocompleteOptionRepository.findOne(platformId, id, type);
    if (!option) {
      throw new BaseException(Errors.CUSTOMER.OPTION_NOT_FOUND(type));
    }
  }

  private async createNotificationPreferences(platformId: number, customerId: number, preferences: NotificationType[]) {
    const preferencesToCreate = preferences.map((type) => ({ customerId, platformId, type }));
    await this.notificationPreferenceRepository.createMany(preferencesToCreate);
  }

  private async updateNotificationPreferences(platformId: number, customerId: number, preferences: NotificationType[]) {
    await this.notificationPreferenceRepository.deleteMany({ customerId, platformId });
    await this.createNotificationPreferences(platformId, customerId, preferences);
  }

  async updateCustomerPoint(platformId: number, id: number, data: { accumulatedPointDelta: number, loyaltyPointDelta: number }) {
    const existCustomer = await this.customerRepository.getCustomerById(id);

    if (!existCustomer) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_NOT_FOUND);
    }

    const newTier = await this.customerRepository.findTierWithAccumulatedPoint(platformId, existCustomer.accumulatedPoint + data.accumulatedPointDelta);

    if (!newTier) {
      throw new BaseException(Errors.TIER.TIER_NOT_FOUND);
    }

    return this.customerRepository.update(id, platformId, {
      accumulatedPoint: {
        increment: data.accumulatedPointDelta,
      },
      loyaltyPoint: {
        increment: data.loyaltyPointDelta,
      },
      ...(newTier.id !== existCustomer.tierId && {
        tierId: newTier.id,
      }),
    });
  }

  async updateCustomerStatus(id: number, platformId: number, isActive: boolean) {
    const existTier = await this.customerRepository.getCustomerById(id);

    if (!existTier) {
      throw new BaseException(Errors.TIER.TIER_NOT_FOUND);
    }

    return this.customerRepository.update(id, platformId, {
      isActive,
    });
  }

  async getAllVisitImagesByCustomerId(platformId: number, customerId: number) {
    const request = new GetAllVisitImagesByCustomerIdRequest({
      platformId,
      customerId,
    });
    const response = await this.clinicGrpcClient.getAllVisitImagesByCustomerId(request);
    const result = new GetAllVisitImagesByCustomerIdResponse(await firstValueFrom(response));

    return result;
  }

  async findCustomersByPhone(platformId: number, phones: string[]) {
    const customers = await this.customerRepository.findCustomersByPhone(platformId, phones);

    return { customers };
  }

  async export(platformId: number, filter: FilterCustomerParams, limit: number, offset: number) {
    const result = await this.customerRepository.exportCustomers(platformId, filter, offset, limit);

    const data = result.map((one, index) => ({
      index: offset + index + 1,
      id: one.id,
      name: one.name,
      email: one.email,
      sex: one.sex,
      birth: one.birth ? moment.tz(one.birth, 'Asia/Bangkok').format('DD/MM/yyyy') : '',
      province: one.province,
      district: one.district,
      ward: one.ward,
      address: one.address,
      group: one.group.name,
      studentDueDate: one.studentDueDate ? moment.tz(one.studentDueDate, 'Asia/Bangkok').format('DD/MM/yyyy') : '',
      referrerName: one.referrerCustomer?.name,
      contactChannel: one.contactChannel?.name,
      companySource: one.companySource?.name,
      tiktoker: one.tiktoker?.name,
      occupation: one.occupation,
      ethnicity: one.ethnicity,
      identificationNumber: one.identificationNumber,
      healthId: one.healthId,
      notificationPreferences: one.notificationPreferences
        ?.map((preference) => NOTIFICATION_PREFERENCE[preference.type])
        ?.join(', '),
      images: one.images?.map((image) => image.url).join(' , '),
      staffs: one.staffAssignments
        ?.map((staff) => `${staff.staffName} - ${staff.title?.name}`)
        .join(', '),
      card: one.tier?.name,
      accumulatedPoint: one.accumulatedPoint,
      loyalPoint: one.loyaltyPoint,
      createdAt: moment.tz(one.createdAt, TIMEZONE_VN).format('DD/MM/yyyy'),
      updatedAt: moment.tz(one.updatedAt, TIMEZONE_VN).format('DD/MM/yyyy'),
    }));

    const mappedData = data.map((one) => mapKeys(one, EXPORT_CUSTOMER_MAPPING));

    return mappedData;
  }

  async getStaffAssignments(platformId: number, filter: { staffIds: number[] }) {
    const staffAssignments = await this.staffAssignmentRepository.findAll(platformId, filter);

    return staffAssignments;
  }

  async findCustomersByIds(platformId: number, customerIds: number[]) {
    return this.customerRepository.findCustomersByIds(platformId, customerIds);
  }

  async getStaffAssignmentsByCustomerId(platformId: number, customerId: number) {
    return this.staffAssignmentRepository.findByCustomerId(platformId, customerId);
  }

  async updateVisitCustomerStaffAssignments(
    platformId: number,
    customerId: number,
    staffs: {
      staffId: number;
      staffName: string;
      staffPhone: string;
      staffTitleId: number;
    }[],
  ) {
    const updateVisitCashierBody = new UpdateCustomerStaffAssignmentRequest({
      platformId,
      customerId,
      staffs,
    });

    try {
      await firstValueFrom(this.clinicGrpcClient.updateCustomerStaffAssignment(updateVisitCashierBody));
    } catch {
      throw new BaseException(Errors.CLINIC.UPDATE_VISIT_CASHIER_FAILED);
    }

    return {
      customerId,
    };
  }

  async updateCustomerAppointmentDeliveryMethod(platformId: number, customerId: number, appointmentDeliveryMethod: string) {
    const customer = await this.customerRepository.getCustomerById(customerId);

    if (!customer) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_NOT_FOUND);
    }

    if (!Object.values(AppointmentDeliveryMethod).includes(appointmentDeliveryMethod as AppointmentDeliveryMethod)) {
      throw new BaseException(Errors.CUSTOMER.INVALID_APPOINTMENT_DELIVERY_METHOD);
    }

    return this.customerRepository.update(customerId, platformId, {
      appointmentDeliveryMethod: appointmentDeliveryMethod as AppointmentDeliveryMethod,
    });
  }

  async createCustomerGrpc(
    {
      platformId,
      data,
      creatorInfo,
    }: {
      platformId: number;
      data: { name: string, phone: string, contactChannelId?: number, companySourceId?: number };
      creatorInfo: CreatorInfo;
    },
  ) {
    const groups = await this.categoriesRepository.getCategories(platformId, CategoryType.customer_group);

    const groupDefault = groups.find((g) => g.isDefault);

    if (groupDefault) {
      const customer = await this.createCustomer(platformId, {
        name: data.name,
        phone: data.phone,
        groupId: groupDefault.id,
      }, creatorInfo);

      return customer;
    }

    return null;
  }
}
