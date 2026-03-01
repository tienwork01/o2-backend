import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

import {
  CACHE_CONSTANT, COMMON_CONSTANT, Errors, OTP_ENV, TEST_OTP_DEFAULT, TEST_PHONE_WHITELIST,
} from '@n-constants';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { redisTopics } from '@n-constants/redis-topic.constant';
import { CategoryType } from '@n-database/kysely/enums';
import { BaseException } from '@n-exceptions';
import { CategoriesRepository } from '@n-modules/auth-service/categories/categories.repository';
import { SetStaffActiveStatusRequest } from '@n-protos/gen/src/protos/clinic-services_pb';
import { EncryptPasswordRequest, EncryptPasswordResponse } from '@n-protos/gen/src/protos/integration-services_pb';
import { SendOtpToCustomerRequest } from '@n-protos/gen/src/protos/notification-services_pb';
import { generateOtpCode } from '@n-utils/otp-generator.util';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { ClientGrpc, ClientProxy } from '@nestjs/microservices';
import { OtpDeliveryMethod } from '@prisma/client';
import { Cache } from 'cache-manager';
import { firstValueFrom } from 'rxjs';
import { RolesRepository } from '../roles/roles.repository';
import {
  CreateUserDto,
  FilterUserDto,
  SearchUserDto,
  UpdateUserDto,
} from './dto';
import { UpdateStaffEventDto } from './dto/event.dto';
import { RequestOtpDto } from './dto/request-otp.dto';
import { UpdatePasswordUserDto } from './dto/update-password-user.dto';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService implements OnModuleInit {
  private clinicClient;

  private integrationClient;

  private notificationClient;

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly rolesRepository: RolesRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly configService: ConfigService,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('INTEGRATION_GRPC_SERVICE') private readonly integrationGrpc: ClientGrpc,
    @Inject('NOTIFICATION_GRPC_SERVICE') private readonly notificationGrpc: ClientGrpc,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @Inject(InjectTokens.AUTH_SERVICE) private readonly redisClient: ClientProxy,
  ) { }

  onModuleInit() {
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
    this.integrationClient = this.integrationGrpc.getService('IntegrationServices');
    this.notificationClient = this.notificationGrpc.getService('NotificationServices');
  }

  async createUser(createUserDto: CreateUserDto, platformId: number) {
    const {
      phone,
      password,
      roleIds,
      categoryIds,
      ...rest
    } = createUserDto;

    const newUserData: any = {
      platformId,
      ...rest,
    };

    // Check phone exist
    const isValidPhone = await this.usersRepository.findUserByPhone({
      phone,
      platformId,
      enrichPermission: false,
      statuses: [true, false],
    });
    if (isValidPhone) {
      throw new BaseException(Errors.AUTH.PHONE_EXISTED);
    }
    newUserData.phone = phone;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    newUserData.password = hashedPassword;

    // Check role exist
    if (roleIds) {
      const isValidListRoles = await this.rolesRepository.checkRolesExistence(
        roleIds,
        platformId,
      );
      if (!isValidListRoles) throw new BaseException(Errors.ROLE.INVALID_ROLE);
      const listRoles = roleIds.map((roleId) => ({
        platformId,
        roleId,
      }));
      newUserData.userRoles = {
        create: [...listRoles],
      };
    }

    // Check category exist
    if (categoryIds) {
      const isValidListCategories =
        await this.categoriesRepository.checkCategoriesExistence(
          categoryIds,
          platformId,
        );
      if (!isValidListCategories) throw new BaseException(Errors.CATEGORY.INVALID_CATEGORY);
      const listCategories = categoryIds.map((categoryId) => ({
        platformId,
        categoryId,
      }));
      newUserData.userCategories = {
        create: [...listCategories],
      };
    }

    // Check code exist
    if (createUserDto.code) {
      const isCodeExist = await this.usersRepository.findByCode(createUserDto.code, platformId);
      if (isCodeExist) {
        throw new BaseException(Errors.USER.CODE_EXISTED);
      }
      newUserData.code = createUserDto.code;
    }

    if (createUserDto.prescriptionInterconnectPassword) {
      const encryptPasswordRequest = new EncryptPasswordRequest({
        password: createUserDto.prescriptionInterconnectPassword,
      });
      const encryptPassword = this.integrationClient.encryptPassword(encryptPasswordRequest);

      const encryptPasswordResponse = new EncryptPasswordResponse(await firstValueFrom(encryptPassword));

      newUserData.prescriptionInterconnectPassword = encryptPasswordResponse.encryptedPassword;
    }

    try {
      const newUser = await this.usersRepository.createUser(newUserData);
      return newUser;
    } catch (error) {
      throw new BaseException(Errors.DEFAULT);
    }
  }

  async getListUser(
    page?: number,
    pageSize?: number,
    filter?: FilterUserDto,
    search?: SearchUserDto,
    platformId?: number,
  ) {
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const filterCategoryIds = filter?.categoryIds ?? [];

    // Check for categories that have parentId in metadata
    if (filter?.parentCategoryId) {
      const parentCategory = await this.categoriesRepository.getCategoryById(platformId, filter.parentCategoryId);
      if ((parentCategory.metadata as { parentId: number })?.parentId) {
        const childCategories = await this.categoriesRepository.getChildCategories(platformId, filter.parentCategoryId);

        if (childCategories.length > 0) {
          filterCategoryIds.push(...childCategories.map(({ id }) => id));
        } else {
          return {
            page,
            pageSize: limit,
            totalPage: 0,
            count: 0,
            items: [],
          };
        }
      }
    }

    const categoryResult = await this.categoriesRepository.separateCategories(
      filterCategoryIds,
    );

    const { total, users } = await this.usersRepository.findListUser({
      platformId,
      statuses: filter?.isActive,
      categoryIdsGroupByType: categoryResult,
      roleIds: filter?.roleIds,
      searchQuery: search?.search,
      limit,
      offset,
      isPharmacist: filter?.isPharmacist,
    });

    return {
      page,
      pageSize: limit,
      totalPage: Math.ceil(Number(total) / limit),
      count: total,
      items: users.map((user) => {
        const data = { ...user, fullPhone: user.phone, hasPrescriptionInterconnectPassword: !!user.prescriptionInterconnectPassword };
        delete user.prescriptionInterconnectPassword;
        return data;
      }),
    };
  }

  async getListUserNotPagination(
    filter?: FilterUserDto,
    search?: SearchUserDto,
    platformId?: number,
    staffIds?: number[],
  ) {
    const categoryResult = await this.categoriesRepository.separateCategories(
      filter?.categoryIds,
    );

    const { total, users } = await this.usersRepository.findListUser({
      platformId,
      categoryIdsGroupByType: categoryResult,
      searchQuery: search?.search,
      statuses: filter?.isActive,
      staffIds,
      isPharmacist: filter?.isPharmacist,
    }, true);

    return {
      count: total,
      items: users,
    };
  }

  async getUserById(platformId: number, id: number) {
    const user = await this.usersRepository.findUserById(platformId, {
      id,
      enrichRole: true,
    });
    if (!user) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }

    const titleIds = (user.userCategories || [])
      .filter((item) => item.category?.categoryType === CategoryType.title)
      .map((item) => item.categoryId);

    return {
      ...user,
      titleIds,
    };
  }

  async getUserByName(platformId: number, name: string) {
    const user = await this.usersRepository.findUserByName(platformId, name);
    if (!user) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }

    return user;
  }

  async getStaffByIdWithTitle(platformId: number, ids: number[]) {
    return this.usersRepository.findStaffByIdWithTitle(platformId, ids);
  }

  async getStaffByTitleIds(platformId: number, titlesIds: number[]) {
    return this.usersRepository.getStaffByTitleIds(platformId, titlesIds);
  }

  async updateUserById(id: number, updateUserDto: UpdateUserDto, platformId: number) {
    const {
      phone,
      password,
      roleIds,
      categoryIds,
      ...rest
    } = updateUserDto;

    const updateUserData: any = {
      ...rest,
    };

    // Get user by id
    const getUserById = await this.usersRepository.findUserById(platformId, { id, statuses: [true, false] });

    // Get list categories and name by user id
    const userCategories = await this.categoriesRepository.getListCategoriesAndNameByUserId(id, CategoryType.title);
    const userBranchIds = await this.categoriesRepository.getListCategoriesByUserId(id, CategoryType.branch);

    // Get list categories
    const categories = await this.categoriesRepository.separateCategoriesWithName(categoryIds);

    const deleteIntegrationPrescriptionTokens = async (prescriptionInterconnectCode?: string) => {
      await Promise.all(userBranchIds.map(async (branchId) => {
        if (prescriptionInterconnectCode) {
          await this.cacheManager.del(
            CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_DOCTOR_TOKEN(branchId, prescriptionInterconnectCode),
          );
          await this.cacheManager.del(CACHE_CONSTANT.INTEGRATED_PRESCRIPTION_DOCTOR_ACTIVE_BRANCH(prescriptionInterconnectCode));
        }
      }));
    };

    // Check phone exist
    if (phone && getUserById.phone !== phone) {
      const isPhoneExist = await this.usersRepository.findUserByPhone(
        {
          phone,
          platformId,
          enrichPermission: false,
          statuses: [true, false],
        },
      );
      if (isPhoneExist) {
        throw new BaseException(Errors.AUTH.PHONE_EXISTED);
      }

      updateUserData.phone = phone;
    }

    // Hash password
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateUserData.password = hashedPassword;
    }

    if (updateUserDto.prescriptionInterconnectCode && updateUserDto.prescriptionInterconnectCode !== getUserById.prescriptionInterconnectCode) {
      await deleteIntegrationPrescriptionTokens(getUserById.prescriptionInterconnectCode);
    }

    if (updateUserDto.prescriptionInterconnectPassword) {
      const encryptPasswordRequest = new EncryptPasswordRequest({
        password: updateUserDto.prescriptionInterconnectPassword,
      });
      const encryptPassword = this.integrationClient.encryptPassword(encryptPasswordRequest);
      const encryptPasswordResponse = new EncryptPasswordResponse(await firstValueFrom(encryptPassword));
      updateUserData.prescriptionInterconnectPassword = encryptPasswordResponse.encryptedPassword;

      await deleteIntegrationPrescriptionTokens(getUserById.prescriptionInterconnectCode);
    }

    // Check role exist
    if (roleIds) {
      const isValidListRoles = await this.rolesRepository.checkRolesExistence(
        roleIds,
        platformId,
      );
      if (!isValidListRoles) throw new BaseException(Errors.ROLE.INVALID_ROLE);
      const listRoles = roleIds.map((roleId) => ({
        platformId,
        roleId,
      }));
      updateUserData.userRoles = {
        deleteMany: {},
        create: [...listRoles],
      };
      await this.cacheManager.del(`${CACHE_CONSTANT.USER_PERMISSIONS}${id}`);
    }

    // Check category exist
    if (categoryIds) {
      const isValidListCategories =
        await this.categoriesRepository.checkCategoriesExistence(
          categoryIds,
          platformId,
          true,
        );
      if (!isValidListCategories) throw new BaseException(Errors.CATEGORY.INVALID_CATEGORY);
      const listCategories = categoryIds.map((categoryId) => ({
        platformId,
        categoryId,
      }));
      updateUserData.userCategories = {
        deleteMany: {},
        create: [...listCategories],
      };
    }

    // Check code exist
    if (updateUserDto.code && getUserById.code !== updateUserDto.code) {
      const isCodeExist = await this.usersRepository.findByCode(updateUserDto.code, platformId);
      if (isCodeExist) {
        throw new BaseException(Errors.USER.CODE_EXISTED);
      }
      updateUserData.code = updateUserDto.code;
    }

    let user;
    try {
      user = await this.usersRepository.updateUser(id, updateUserData);
      if (rest.isActive !== getUserById.isActive) {
        await firstValueFrom(this.clinicClient.setStaffActiveStatus(new SetStaffActiveStatusRequest({
          platformId,
          staffId: id,
          isActive: user.isActive,
        })));
      }

      const titleIds = categories?.title?.map(({ id: titleId }) => titleId);
      const shouldUpdateQueueStaff =
        (rest.name && rest.name !== getUserById.name) ||
        (phone && phone !== getUserById.phone) ||
        (titleIds && titleIds.length > 0 && titleIds[0] !== userCategories[0]?.id);

      if (shouldUpdateQueueStaff) {
        const updateStaffEventBody: UpdateStaffEventDto = {
          staffId: id,
          staffName: rest.name || getUserById.name,
          staffPhone: phone || getUserById.phone,
          staffTitleId: titleIds?.[0] || userCategories[0]?.id,
        };

        this.redisClient.emit<string>(redisTopics.UPDATE_STAFF, updateStaffEventBody);
      }
    } catch (error) {
      throw new BaseException(Errors.DEFAULT);
    }

    return user;
  }

  async deleteUserById(id: number, platformId: number) {
    const deletedUser = await this.usersRepository.softDelete(id);

    if (!deletedUser) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }

    try {
      await firstValueFrom(this.clinicClient.setStaffActiveStatus(new SetStaffActiveStatusRequest({
        platformId,
        staffId: id,
        isActive: false,
      })));
    } catch (error) {
      throw new BaseException(Errors.DEFAULT);
    }

    return deletedUser;
  }

  async updatePasswordUser(
    id: number,
    { oldPassword, newPassword }: UpdatePasswordUserDto,
    platformId: number,
  ) {
    const user = await this.usersRepository.findUserById(platformId, { id, statuses: [true, false] });
    if (!user) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      throw new BaseException(Errors.AUTH.PASSWORD_NOT_MATCH);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    return this.usersRepository.updatePassword(id, hashedPassword);
  }

  public async requestOtp(platformId: number, userId: number, data: RequestOtpDto) {
    const { otpDeliveryMethod } = data;

    const user = await this.usersRepository.findUserById(platformId, { id: userId });

    const { phone, email } = user;

    await this.validateOtpRequestAndSaveLastRequestTime(phone, CACHE_CONSTANT.SIGN_IN_CUSTOMER_OTP_CODE);

    let otpCode: string;

    if (this.configService.get('app.otpEnv') === OTP_ENV.BETA || TEST_PHONE_WHITELIST.includes(phone)) {
      otpCode = TEST_OTP_DEFAULT; // Default OTP for test accounts
    } else {
      otpCode = generateOtpCode();

      await this.sendOtp(platformId, otpCode, {
        phone,
        email,
        otpDeliveryMethod,
      });
    }

    await this.updateOtpInUser(userId, otpCode);

    return null;
  }

  // REQUEST OTP REDIS
  private async validateOtpRequestAndSaveLastRequestTime(phone: string, prefix: string) {
    // Check if there's a recent request for this phone number
    const lastRequestKey = `LAST_REQUEST_KEY_${prefix}${phone}`;
    const lastRequestTime = await this.cacheManager.get(lastRequestKey);

    const OTP_RESEND_TIME = this.configService.get('app.mobileOtpResendTime');

    if (lastRequestTime) {
      const timeElapsed = Date.now() - parseInt(lastRequestTime as string, 10);

      if (timeElapsed < OTP_RESEND_TIME) {
        const remainingTime = Math.ceil((OTP_RESEND_TIME - timeElapsed) / 1000);
        throw new BaseException({
          ...Errors.OTP.RATE_LIMIT_EXCEEDED,
          message: `Please wait ${remainingTime} seconds before requesting another OTP`,
        });
      }
    }

    // Store last request timestamp
    await this.cacheManager.set(
      lastRequestKey,
      Date.now().toString(),
      {
        ttl: OTP_RESEND_TIME / 1000,
      },
    );
  }

  private async sendOtp(platformId: number, otpCode: string, data: { phone?: string; email?: string; otpDeliveryMethod: OtpDeliveryMethod }) {
    const requestData = new SendOtpToCustomerRequest({
      platformId,
      otpCode,
      data,
    });

    try {
      const request = await this.notificationClient.sendOtpToCustomer(requestData);

      await firstValueFrom(request);
    } catch (error) {
      throw new BaseException(Errors.OTP.ERROR_SENDING_OTP);
    }
  }

  // OTP IN USER
  private async updateOtpInUser(userId: number, otpCode: string) {
    const otpExpiredTime = this.configService.get('app.mobileOtpExpTime');
    const otpExpiredAt = new Date(Number(Date.now()) + Number(otpExpiredTime));

    await this.usersRepository.updateUser(userId, {
      otp: Number(otpCode),
      otpExpiredAt,
    });
  }
}
