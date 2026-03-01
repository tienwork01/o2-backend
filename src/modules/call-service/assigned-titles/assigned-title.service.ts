import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import {
  FindStaffByTitleIdsRequest, FindStaffByTitleIdsResponse,
} from '@n-protos/gen/src/protos/auth-services_pb';
import { makePaginationResponse } from '@n-utils';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { CategoryType } from '@prisma/client';
import { firstValueFrom } from 'rxjs';
import { CategoryRepository } from '../categories/category.repository';
import { AssignedTitleRepository } from './assigned-title.repository';
import { CreateAssignedTitleParams } from './dto/create-assigned-title.dto';
import { FilterAssignedTitleParams } from './dto/filter-assigned-title.dto';
import { UpdateAssignedTitleParams } from './dto/update-assigned-title.dto';

@Injectable()
export class AssignedTitleService {
  private authClient;

  constructor(
    private readonly assignedTitleRepository: AssignedTitleRepository,
    private readonly categoryRepository: CategoryRepository,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.authClient = this.authGrpc.getService('AuthServices');
  }

  async create(platformId: number, data: CreateAssignedTitleParams) {
    const assignedTitles = await this.assignedTitleRepository.findByTitle(platformId, data.titleId, true);

    if (assignedTitles.length > 0) {
      throw new BaseException(Errors.CALL.CALL_EXISTED);
    }

    const checkTitleExistence = await this.categoryRepository.checkCategoriesExistence([data.titleId], platformId, CategoryType.title);
    if (!checkTitleExistence) {
      throw new BaseException(Errors.CALL.TITLE_NOT_FOUND);
    }

    return this.assignedTitleRepository.create({
      titleId: data.titleId,
      isActive: data.isActive ?? true,
      platformId,
    });
  }

  async findAll(platformId: number, filter: FilterAssignedTitleParams) {
    const { page, pageSize } = filter;
    const data = await this.assignedTitleRepository.findAll(
      platformId,
      filter,
    );

    const count = await this.assignedTitleRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async update(platformId: number, id: number, data: UpdateAssignedTitleParams) {
    const assignedTitle = await this.assignedTitleRepository.findOne(platformId, id, true);
    if (!assignedTitle) {
      throw new BaseException(Errors.CALL.CALL_NOT_FOUND);
    }

    return this.assignedTitleRepository.update(platformId, id, data);
  }

  async getAllAssignedTitles(platformId: number) {
    const assignedTitles = await this.assignedTitleRepository.findAll(platformId);
    const titleIds = assignedTitles.map((title) => title.titleId);

    let staffs = [];
    if (titleIds.length) {
      const findStaffByTitleIdsRequest = new FindStaffByTitleIdsRequest({
        platformId,
        titleIds,
      });

      const findStaffByTitleIds = this.authClient.findStaffByTitleIds(findStaffByTitleIdsRequest);
      const result = new FindStaffByTitleIdsResponse(await firstValueFrom(findStaffByTitleIds));
      staffs = result.staffs;
    }

    return staffs.map((staff) => ({
      id: staff.staffId,
      name: staff.staffName,
    }));
  }
}
