import {
  Controller,
} from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { MobileUsersService } from './mobile-users.service';

@Controller()
export class MobileUsersGrpcController {
  constructor(
    private readonly mobileUsersService: MobileUsersService,
  ) { }

  @GrpcMethod('AuthServices', 'getListActiveStaffIdsByIds')
  async getListActiveStaffIdsByIds(data: {
    platformId: number;
    staffIds: number[];
  }) {
    const result = await this.mobileUsersService.getListActiveStaffIdsByIds(data.platformId, data.staffIds);

    return {
      activeStaffIds: result.map((item) => item.id),
    };
  }
}
