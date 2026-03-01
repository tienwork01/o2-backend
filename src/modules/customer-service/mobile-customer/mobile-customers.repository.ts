import { Injectable } from '@nestjs/common';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { MobileAppStatus, OptionType, Prisma } from '@prisma/client';

@Injectable()
export class MobileCustomerRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  async findCustomerById(platformId: number, customerId: number, include?: Prisma.CustomerServiceCustomerInclude) {
    return this.prismaReplicaService.customerServiceCustomer.findUnique({
      where: {
        id: customerId,
        platformId,
      },
      include,
    });
  }

  async findCustomerByPhoneAndReturnId(platformId: number, customerPhone: string) {
    return this.prismaReplicaService.customerServiceCustomer.findFirst({
      where: {
        platformId,
        phone: customerPhone,
      },
      select: {
        id: true,
      },
    });
  }

  async findCustomerByPhoneAndReturn(platformId: number, customerPhone: string) {
    return this.prismaReplicaService.customerServiceCustomer.findFirst({
      where: {
        platformId,
        phone: customerPhone,
      },
    });
  }

  async createCustomer(data: Prisma.CustomerServiceCustomerUncheckedCreateInput) {
    return this.prismaService.customerServiceCustomer.create({
      data,
    });
  }

  async updateCustomerOtp(id: number, data: { otp: string, otpExpiredAt: Date }) {
    return this.prismaService.customerServiceCustomer.update({
      where: { id },
      data,
    });
  }

  async updateCustomer(customerId: number, updatedData: Prisma.CustomerServiceCustomerUpdateInput) {
    return this.prismaService.customerServiceCustomer.update({
      where: { id: customerId },
      data: updatedData,
    });
  }

  async getContactChannelByName(platformId: number, name: string) {
    return this.prismaReplicaService.customerServiceAutocompleteOption.findFirst({
      where: {
        platformId,
        name,
        type: OptionType.CONTACT_CHANNEL,
      },
    });
  }

  async updateMobileAppStatus(customerId: number, mobileAppStatus: MobileAppStatus) {
    return this.prismaService.customerServiceCustomer.update({
      where: { id: customerId },
      data: { mobileAppStatus },
    });
  }
}
