import {
  Controller,
} from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { UsersService } from './users/users.service';
import { AuthService } from './auth/auth.service';
import { RolesService } from './roles/roles.service';
import { SignaturesService } from './signatures/signatures.service';

@Controller()
export class AuthServiceGrpcController {
  constructor(
    private readonly userService: UsersService,
    private readonly authService: AuthService,
    private readonly rolesService: RolesService,
    private readonly signaturesService: SignaturesService,
  ) { }

  @GrpcMethod('AuthServices', 'findStaffById')
  async findStaffById(data: {
    platformId: number;
    staffIds: number[];
  }) {
    const result = await this.userService.getStaffByIdWithTitle(data.platformId, data.staffIds);

    return {
      staffs: result.map((staff) => ({
        staffId: staff.id,
        staffName: staff.name,
        staffPhone: staff.phone,
        staffTitleId: staff.userCategories.length ? staff.userCategories[0].categoryId : null,
        staffTitles: staff.userCategories.length ? staff.userCategories.map((one) => one.category.name) : null,
        staffLegalName: staff.legalName,
        staffAvatarUrl: staff.avatarUrl,
        prescriptionInterconnectCode: staff.prescriptionInterconnectCode,
        prescriptionInterconnectPassword: staff.prescriptionInterconnectPassword,
      })),
    };
  }

  @GrpcMethod('AuthServices', 'findStaffByTitleIds')
  async findStaffByTitleIds(data: {
    platformId: number;
    titleIds: number[];
  }) {
    const result = await this.userService.getStaffByTitleIds(data.platformId, data.titleIds);

    return {
      staffs: result.map((staff) => ({
        staffId: staff.id,
        staffName: staff.name,
        staffPhone: staff.phone,
      })),
    };
  }

  @GrpcMethod('AuthServices', 'getQRCodeToken')
  async getQRCodeToken(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.authService.getQRCodeToken(data.platformId, data.customerId);

    return {
      qrCodeToken: result.qrCodeToken,
    };
  }

  @GrpcMethod('AuthServices', 'getListUsers')
  async getListUsers(data: {
    platformId: number;
    page: number;
    pageSize: number;
    search?: string;
    categoryIds?: number[];
    isActive?: boolean[];
    roleIds?: number[];
    parentCategoryId?: number;
  }) {
    const result = await this.userService.getListUser(
      data.page,
      data.pageSize,
      {
        categoryIds: data.categoryIds || [],
        isActive: data.isActive,
        roleIds: data.roleIds,
        parentCategoryId: data.parentCategoryId,
      },
      { search: data.search },
      data.platformId,
    );

    return {
      users: result.items.map((user) => ({
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        avatarUrl: user.avatarUrl,
        legalName: user.legalName,
      })),
      total: result.count,
      page: result.page,
      pageSize: result.pageSize,
      totalPage: result.totalPage,
    };
  }

  @GrpcMethod('AuthServices', 'getListRolesByIds')
  async getListRoles(data: {
    platformId: number;
    ids: number[];
  }) {
    const result = await this.rolesService.getListRolesByIds(data.platformId, data.ids);

    return {
      roles: result.map((role) => ({
        id: role.id,
        name: role.name,
      })),
    };
  }

  @GrpcMethod('AuthServices', 'signData')
  async signData(data: {
    platformId: number;
    userId: number;
    data: string;
  }) {
    const result = await this.signaturesService.signData(data.platformId, data.userId, data.data);

    return {
      signature: result,
    };
  }
}
