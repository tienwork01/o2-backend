import { Injectable } from '@nestjs/common';
import { BranchRepository } from './branch.repository';
import { NearestBranchDto } from './dto/nearest-branch.dto';

@Injectable()
export class BranchService {
  constructor(private readonly branchRepository: BranchRepository) { }

  async getNearestBranch(platformId: number, filter: NearestBranchDto) {
    const { lat, long } = filter;
    return this.branchRepository.findNearestBranch(platformId, lat, long);
  }
}
