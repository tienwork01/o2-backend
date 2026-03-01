import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CustomersService } from './customers/customers.service';
import { CreateLoyaltyPointTransactionDto } from './loyalty-point-transactions/dtos/create-loyalty-point-transaction.dto';
import { LoyaltyPointTransactionsService } from './loyalty-point-transactions/loyalty-point-transactions.service';
import { TiersService } from './tiers/tiers.service';
import { UpdateCustomerUpcomingAppointmentDto } from './upcoming-appointments/dto/update-customer-upcoming-appoinment.dto';
import { UpcomingAppointmentService } from './upcoming-appointments/upcoming-appointment.service';
import { CreateCustomerUpcomingAppointmentDto } from './upcoming-appointments/dto/create-customer-upcoming-appointment.dto';

@Controller()
export class CustomerServiceGrpcController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly loyaltyPointTransactionService: LoyaltyPointTransactionsService,
    private readonly tiersService: TiersService,
    private readonly upcomingAppointmentService: UpcomingAppointmentService,
  ) { }

  @GrpcMethod('CustomerServices', 'findCustomerById')
  async findCustomerGrpc(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.customersService.findCustomerWithFullPhone(data.platformId, data.customerId);
    return result;
  }

  @GrpcMethod('CustomerServices', 'findCustomersByIds')
  async findCustomersByIdsGrpc(data: {
    platformId: number;
    customerIds: number[];
  }) {
    const result = await this.customersService.findCustomersByIds(data.platformId, data.customerIds);
    return {
      customers: result,
    };
  }

  @GrpcMethod('CustomerServices', 'findCustomerByPhone')
  async findCustomerByPhone(data: {
    platformId: number;
    customerPhone: string;
  }) {
    const result = await this.customersService.findCustomerByPhone(data.platformId, data.customerPhone);
    return {
      id: result?.id,
      name: result?.name,
      phone: data?.customerPhone,
    };
  }

  @GrpcMethod('CustomerServices', 'updateCustomerLoyaltyPoints')
  async updateCustomerGrpc(data: {
    platformId: number,
    customerId: number,
    body: {
      accumulatedPointDelta: number;
      loyaltyPointDelta: number;
    },
  }) {
    await this.customersService.updateCustomerPoint(data.platformId, data.customerId, data.body);
    return 'Update customer point successfully';
  }

  @GrpcMethod('CustomerServices', 'createLoyaltyPointTransaction')
  async create(data: {
    platformId: number;
    body: CreateLoyaltyPointTransactionDto
  }) {
    const result = await this.loyaltyPointTransactionService.create(data.platformId, data.body);
    return {
      createdLoyaltyPointTransactionId: result.id,
    };
  }

  @GrpcMethod('CustomerServices', 'deleteLoyaltyPointTransactionById')
  async delete(data: {
    platformId: number;
    loyaltyPointTransactionId: number;
  }) {
    const result = await this.loyaltyPointTransactionService.deleteById(data.platformId, data.loyaltyPointTransactionId);
    return {
      deletedLoyaltyPointTransactionId: result.id,
    };
  }

  @GrpcMethod('CustomerServices', 'findCustomersByPhone')
  async findCustomersByPhoneGrpc(data: {
    platformId: number;
    customerPhones: string[];
  }) {
    const result = await this.customersService.findCustomersByPhone(data.platformId, data.customerPhones);
    return result;
  }

  @GrpcMethod('CustomerServices', 'getStaffAssignments')
  async getStaffAssignments(data: {
    platformId: number;
    staffIds: number[];
  }) {
    const staffAssignments = await this.customersService.getStaffAssignments(data.platformId, { staffIds: data.staffIds });
    return {
      staffAssignments,
    };
  }

  @GrpcMethod('CustomerServices', 'findCustomerTiers')
  async findCustomerTierByIdGrpc(data: {
    platformId: number;
    ids: number[];
  }) {
    const result = await this.tiersService.getTiersByIds(data.platformId, data.ids);
    return {
      tiers: result,
    };
  }

  @GrpcMethod('CustomerServices', 'updateCustomerAppointmentDeliveryMethod')
  async updateCustomerAppointmentDeliveryMethod(data: {
    platformId: number;
    customerId: number;
    appointmentDeliveryMethod: string;
  }) {
    const result = await this.customersService.updateCustomerAppointmentDeliveryMethod(data.platformId, data.customerId, data.appointmentDeliveryMethod);
    return {
      updatedCustomerId: result.id,
    };
  }

  @GrpcMethod('CustomerServices', 'createCustomerUpcomingAppointment')
  async createCustomerUpcomingAppointment(data: {
    platformId: number;
    body: CreateCustomerUpcomingAppointmentDto;
  }) {
    const result = await this.upcomingAppointmentService.createUpcomingAppointment(data.platformId, data.body);
    return result;
  }

  @GrpcMethod('CustomerServices', 'updateCustomerUpcomingAppointment')
  async updateCustomerUpcomingAppointment(data: {
    platformId: number;
    body: UpdateCustomerUpcomingAppointmentDto;
  }) {
    const result = await this.upcomingAppointmentService.updateUpcomingAppointment(data.platformId, data.body);
    return result;
  }

  @GrpcMethod('CustomerServices', 'cancelCustomerUpcomingAppointment')
  async cancelCustomerUpcomingAppointment(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.upcomingAppointmentService.cancelUpcomingAppointment(data.platformId, data.customerId);
    return {
      canceledCustomerUpcomingAppointmentId: result.id,
    };
  }

  @GrpcMethod('CustomerServices', 'getStaffAssignmentsByCustomerId')
  async getStaffAssignmentsByCustomerId(data: {
    platformId: number;
    customerId: number;
  }) {
    const staffAssignments = await this.customersService.getStaffAssignmentsByCustomerId(data.platformId, data.customerId);
    return {
      staffAssignments,
    };
  }

  @GrpcMethod('CustomerServices', 'createCustomer')
  async createCustomerGrpc(data: {
    platformId: number;
    name: string;
    phone: string;
    creatorId: number;
    creatorName: string;
    creatorPhone: string;
    creatorTitleIds: number[];
  }) {
    const customer = await this.customersService.createCustomerGrpc({
      platformId: data.platformId,
      data: {
        name: data.name,
        phone: data.phone,
      },
      creatorInfo: {
        creatorId: data.creatorId,
        creatorName: data.creatorName,
        creatorPhone: data.creatorPhone,
        creatorTitleIds: data.creatorTitleIds,
      },
    });
    return {
      customerId: customer.id,
    };
  }
}
