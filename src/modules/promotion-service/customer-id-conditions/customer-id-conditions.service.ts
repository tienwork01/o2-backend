import { Inject, Injectable } from '@nestjs/common';
import { Errors } from '@n-constants';
import { ClientGrpc } from '@nestjs/microservices';
import {
  FindCustomerByIdRequest, FindCustomerByIdResponse, FindCustomersByIdsRequest, FindCustomersByIdsResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { firstValueFrom } from 'rxjs';
import { BaseException } from '@n-exceptions';
import { GetUserDto } from '@n-dtos';
import { makePaginationResponse } from '@n-utils';
import { ImportCustomerIdConditionsDto } from './dtos/import-customer-id-conditions.dto';
import { CustomerIdConditionsRepository } from './customer-id-conditions.repository';

@Injectable()
export class CustomerIdConditionsService {
  private customerClient;

  constructor(
    private readonly customerIdConditionsRepository: CustomerIdConditionsRepository,
    @Inject('CUSTOMER_GRPC_SERVICE') private customerGrpc: ClientGrpc,
  ) {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
  }

  async createMany(user: GetUserDto, promotionId: number, data: ImportCustomerIdConditionsDto[]) {
    const successData = [];
    const errorData = [];

    const { platformId, id: creatorId, name: creatorName } = user;

    // eslint-disable-next-line no-restricted-syntax
    for await (const item of data) {
      try {
        let findCustomerResponse: FindCustomerByIdResponse;

        try {
          const findCustomerRequest = new FindCustomerByIdRequest({
            platformId,
            customerId: item.customerId,
          });

          const findCustomer = this.customerClient.findCustomerById(findCustomerRequest);

          findCustomerResponse = new FindCustomerByIdResponse(await firstValueFrom(findCustomer));
        } catch (error) {
          throw new BaseException(Errors.PROMOTION.CUSTOMER_NOT_FOUND);
        }

        const checkExist = await this.customerIdConditionsRepository.checkExist(platformId, promotionId, item.customerId);

        if (checkExist) {
          const updatedCustomerIdCondition = await this.customerIdConditionsRepository.update(platformId, checkExist.id, {
            customerName: item.customerName || findCustomerResponse.name,
            customerPhone: item.customerPhone || findCustomerResponse.phone,
            creatorId,
            creatorName,
          });

          successData.push({
            ...updatedCustomerIdCondition,
            customerGroup: findCustomerResponse.group,
            customerTier: findCustomerResponse.tier,
          });
        } else {
          const createdCustomerIdCondition = await this.customerIdConditionsRepository.create({
            platformId,
            promotionId,
            customerId: item.customerId,
            customerName: item.customerName || findCustomerResponse.name,
            customerPhone: item.customerPhone || findCustomerResponse.phone,
            creatorId,
            creatorName,
          });

          successData.push({
            ...createdCustomerIdCondition,
            customerGroup: findCustomerResponse.group,
            customerTier: findCustomerResponse.tier,
          });
        }
      } catch (error) {
        errorData.push({
          ...item,
          errorMessage: error?.response?.message,
        });
      }
    }

    return { successData, errorData };
  }

  async getTemplateImportCustomerIdCondition() {
    return [{
      customerId: 1000725,
      customerName: 'Test phiếu',
      customerPhone: '098764444',
    },
    {
      customerId: 1000515,
      customerName: 'TEST khách mới',
      customerPhone: '09876543333',
    },
    ];
  }

  async findCustomerIdConditions(platformId: number, promotionId: number, customerId: number, page: number, pageSize: number) {
    const conditions = await this.customerIdConditionsRepository.findCustomerIdConditions(platformId, promotionId, customerId, page, pageSize);

    if (conditions?.length === 0) {
      return makePaginationResponse([], page, pageSize, 0);
    }

    const findCustomersRequest = new FindCustomersByIdsRequest({
      platformId,
      customerIds: conditions.map((condition) => condition.customerId),
    });

    const findCustomers = await this.customerClient.findCustomersByIds(findCustomersRequest);

    const findCustomersResponse = new FindCustomersByIdsResponse(await firstValueFrom(findCustomers));

    const formattedConditions = conditions.map((condition) => {
      const customer = findCustomersResponse.customers.find((c) => c.id === condition.customerId);
      return {
        ...condition,
        customerTier: customer?.tier,
        customerGroup: customer?.group,
      };
    });

    const count = await this.customerIdConditionsRepository.countCustomerIdConditions(platformId, promotionId);

    return makePaginationResponse(formattedConditions, page, pageSize, Number(count));
  }
}
