import {
  Controller,
  Get,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthMobileToken } from '@n-decorators';
import { BranchService } from './branch.service';
import { NearestBranchDto } from './dto/nearest-branch.dto';

@Controller('mobile-customers')
@ApiTags('Mobile Customers')
export class BranchController {
  constructor(private readonly branchService: BranchService) {}

  @Get('nearest-branch')
  @AuthMobileToken()
  async getNearestBranch(
  @Req() request,
    @Query() filter: NearestBranchDto,
  ) {
    const platformId = request?.user?.platformId || 1;
    return this.branchService.getNearestBranch(platformId, filter);
  }
}
