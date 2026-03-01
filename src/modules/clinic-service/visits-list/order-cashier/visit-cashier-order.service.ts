import { Errors } from '@n-constants';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { BaseException } from '@n-exceptions';
import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { VisitCashierOrderRepository } from './visit-cashier-order.repository';

@Injectable()
export class VisitCashierOrderService {
  constructor(
    private readonly visitCashierOrderRepository: VisitCashierOrderRepository,
    @Inject(InjectTokens.CLINIC_SERVICE) private readonly pubClient: ClientProxy,
  ) { }

  async updateVisitCashier(platformId: number, visitId: number, data: {
    cashierStaffId: number;
    cashierStaffName: string;
  }) {
    const visit = await this.visitCashierOrderRepository.findById(platformId, visitId);

    if (!visit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    if (data.cashierStaffId && data.cashierStaffName && visit.cashierStaffId !== data.cashierStaffId && visit.cashierStaffName !== data.cashierStaffName) {
      await this.visitCashierOrderRepository.updateVisitCashier(platformId, visitId, data);
    }
  }
}
