import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { ClientGrpc } from '@nestjs/microservices';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';
import { GetUserDto } from '@n-dtos';
import { GetListRolesByIdsRequest, GetListRolesByIdsResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import { firstValueFrom } from 'rxjs';
import { JwtService } from '@nestjs/jwt';
import { ReportMetabaseType } from '@prisma/client';
// eslint-disable-next-line import/no-extraneous-dependencies
import qs from 'qs';
import { ReportMetabaseRepository } from './report-metabase.repository';
import { UpdateMetabaseDto } from './dtos/update-metabase.dto';
import { UpdateMetabasePermissionDto } from './dtos/update-metabase-permission.dto';
import { FilterMetabaseDto } from './dtos/filter-metabase.dto';

@Injectable()
export class ReportMetabaseService implements OnModuleInit {
  private authClient;

  private metabaseUrl: string;

  private metabaseKey: string;

  private metabaseEmbedKey: string;

  constructor(
    private readonly reportMetabaseRepository: ReportMetabaseRepository,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
  ) {
    this.metabaseUrl = this.configService.get('app.metabaseUrl');
    this.metabaseKey = this.configService.get('app.metabaseKey');
    this.metabaseEmbedKey = this.configService.get('app.metabaseEmbedKey');
  }

  onModuleInit() {
    this.authClient = this.authGrpc.getService('AuthServices');
  }

  async getList(user: GetUserDto, hasViewAllPermission: boolean, filter: FilterMetabaseDto) {
    const { platformId, roleIds } = user;
    const filteredTypes = filter.types?.map((type) => type.toLowerCase());

    try {
      const response = await axios.get(`${this.metabaseUrl}/search`, {
        headers: {
          'x-api-key': this.metabaseKey,
        },
        params: {
          models: filteredTypes,
          archived: false,
        },
        paramsSerializer: (params) => qs.stringify(params, { arrayFormat: 'repeat' }),
      });
      const { data } = response.data;

      const permittedReport = await this.reportMetabaseRepository.getList(platformId, roleIds);

      if (hasViewAllPermission) {
        return data;
      }

      const result = data.filter((item) => {
        const isPermitted = permittedReport.some((report) => report.metabaseId === item.id && report.type.toLowerCase() === item.model.toLowerCase());
        return isPermitted;
      });

      return result;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(error);
      throw new BaseException(Errors.REPORT.ERROR_GET_REPORT_METABASE);
    }
  }

  async renameReport(metabaseId: number, data: UpdateMetabaseDto) {
    const { name, type } = data;
    try {
      const response = await axios.put(`${this.metabaseUrl}/${type.toLowerCase()}/${metabaseId}`, {
        name,
      }, {
        headers: {
          'x-api-key': this.metabaseKey,
        },
      });

      return response.data;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(error);
      throw new BaseException(Errors.REPORT.ERROR_UPDATE_REPORT_METABASE);
    }
  }

  async updatePermission(platformId: number, metabaseId: number, data: UpdateMetabasePermissionDto) {
    const { roleIds, type } = data;
    const getListRolesByIdsReq = new GetListRolesByIdsRequest({
      platformId,
      ids: roleIds,
    });

    const getListRolesByIds = this.authClient.getListRolesByIds(getListRolesByIdsReq);

    const getListRolesByIdsRes = new GetListRolesByIdsResponse(await firstValueFrom(getListRolesByIds));

    if (getListRolesByIdsRes?.roles.length !== roleIds.length) {
      throw new BaseException(Errors.REPORT.SOME_ROLES_NOT_FOUND);
    }

    await this.reportMetabaseRepository.updatePermission(platformId, metabaseId, getListRolesByIdsRes.roles, type);
  }

  async getRoles(user: GetUserDto, metabaseId: number, type: ReportMetabaseType, hasViewAllPermission: boolean) {
    const { platformId, roleIds } = user;
    const roles = await this.reportMetabaseRepository.getRoles(platformId, metabaseId, type);

    console.log('roles', roles);

    console.log('roleIds', roleIds);

    if (!roles.map((role) => role.roleId).some((id) => roleIds.includes(id)) && !hasViewAllPermission) {
      throw new BaseException(Errors.REPORT.NOT_PERMIT_TO_VIEW_REPORT_METABASE);
    }

    return roles;
  }

  async getOne(user: GetUserDto, metabaseId: number, type: ReportMetabaseType, hasViewAllPermission: boolean) {
    await this.getRoles(user, metabaseId, type, hasViewAllPermission);

    try {
      const resource = type === ReportMetabaseType.DASHBOARD ? 'dashboard' : 'question';

      const url = `${this.metabaseUrl}/${resource}/${metabaseId}`;

      const response = await axios.get(url, {
        headers: {
          'x-api-key': this.metabaseKey,
        },

      });

      return {
        ...response.data,
        embedLink: this.generatedEmbedUrl(metabaseId, resource),
      };
    } catch (error) {
      throw new BaseException(Errors.REPORT.ERROR_GET_REPORT_METABASE);
    }
  }

  private generatedEmbedUrl(metabaseId: number, resource: string) {
    const payload = {
      resource: {
        [resource]: metabaseId,
      },
      params: {},
    };

    const token = this.jwtService.sign(payload, {
      secret: this.metabaseEmbedKey,
      expiresIn: '1h', // Set expiration to 1 hour
    });

    const url = `${this.metabaseUrl.replace(/\/api$/, '')}/embed/${resource}/${token}`;

    return url;
  }
}
