import { Inject, Injectable } from '@nestjs/common';
import { Errors } from '@n-constants';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { BaseException } from '@n-exceptions';
import { GetUserDto } from '@n-dtos';
import { makePaginationResponse } from '@n-utils';
import {
  GetProductBySkuResponse, GetProductBySkuRequest, GetListProductByIdsRequest, GetListProductByIdsResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import { ImportProductIdConditionsDto } from './dtos/import-product-id-conditions.dto';
import { ProductIdConditionsRepository } from './product-id-conditions.repository';

@Injectable()
export class ProductIdConditionsService {
  private productClient;

  constructor(
    private readonly productIdConditionsRepository: ProductIdConditionsRepository,
    @Inject('PRODUCT_GRPC_SERVICE') private productGrpc: ClientGrpc,
  ) {
    this.productClient = this.productGrpc.getService('ProductServices');
  }

  async createMany(user: GetUserDto, promotionId: number, data: ImportProductIdConditionsDto[]) {
    const successData = [];
    const errorData = [];

    const { platformId, id: creatorId, name: creatorName } = user;

    const formattedData = data.map((item) => ({
      ...item,
      sku: item.sku?.toString(),
    }));

    // eslint-disable-next-line no-restricted-syntax
    for await (const item of formattedData) {
      try {
        const findProductRequest = new GetProductBySkuRequest({
          sku: item.sku,
        });

        const findProduct = this.productClient.getProductBySku(findProductRequest);

        const findProductResponse = new GetProductBySkuResponse(await firstValueFrom(findProduct));

        if (!findProductResponse.product) {
          throw new BaseException(Errors.PROMOTION.PRODUCT_NOT_FOUND);
        }

        const checkExist = await this.productIdConditionsRepository.checkExist(platformId, promotionId, item.sku);

        if (checkExist) {
          const updatedProductIdCondition = await this.productIdConditionsRepository.update(platformId, checkExist.id, {
            productId: findProductResponse.product.id,
            productName: findProductResponse.product.name,
            sku: item.sku,
            creatorId,
            creatorName,
          });

          successData.push({
            id: updatedProductIdCondition.id,
            name: updatedProductIdCondition.productName,
            sku: updatedProductIdCondition.sku,
            group: findProductResponse.product.group,
            type: findProductResponse.product.productType,
          });
        } else {
          const createdProductIdCondition = await this.productIdConditionsRepository.create({
            platformId,
            promotionId,
            productId: findProductResponse.product.id,
            productName: findProductResponse.product.name,
            sku: item.sku,
            creatorId,
            creatorName,
          });

          successData.push({
            id: createdProductIdCondition.id,
            name: createdProductIdCondition.productName,
            sku: createdProductIdCondition.sku,
            group: findProductResponse.product.group,
            type: findProductResponse.product.productType,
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

  async getTemplateImportProductIdCondition() {
    return [{
      sku: 44717,
    },
    {
      sku: 44723,
    },
    ];
  }

  async findProductIdConditions(platformId: number, promotionId: number, productId: number, page: number, pageSize: number) {
    const conditions = await this.productIdConditionsRepository.findProductIdConditions(platformId, promotionId, productId, page, pageSize);

    if (conditions?.length === 0) {
      return makePaginationResponse([], page, pageSize, 0);
    }

    const findProductsRequest = new GetListProductByIdsRequest({
      platformId,
      ids: conditions.map((condition) => condition.productId),
    });

    const findProducts = await this.productClient.getListProductByIds(findProductsRequest);

    const findProductsResponse = new GetListProductByIdsResponse(await firstValueFrom(findProducts));

    const formattedConditions = conditions.map((condition) => {
      const product = findProductsResponse.products.find((p) => p.id === condition.productId);
      return {
        ...condition,
        productGroup: product?.group,
        productType: product?.productType,
      };
    });

    const count = await this.productIdConditionsRepository.countProductIdConditions(platformId, promotionId);

    return makePaginationResponse(formattedConditions, page, pageSize, Number(count));
  }
}
