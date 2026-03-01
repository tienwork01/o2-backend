import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import {
  GetListProductByIdsRequest, GetListProductByIdsResponse, GetListProductsRequest, GetListProductsResponse,
  UpdateProductByIdRequest,
} from '@n-protos/gen/src/protos/product-services_pb';
import { mapKeys } from '@n-utils/map-key.util';
import { EXPORT_INVOICE_PRODUCTS_MAPPING } from '@n-constants/mapping.constant';
import { BaseException } from '@n-exceptions';
import { Errors, PRODUCT_GROUPS } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import moment from 'moment';
import { FilterInvoiceProductDto } from './dto/filter-invoice-product.dto';
import { InvoiceProductsRepository } from './invoice-products.repository';

@Injectable()
export class InvoiceProductsService implements OnModuleInit {
  private productGrpcClient;

  constructor(
    private readonly invoiceProductsRepository: InvoiceProductsRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,

  ) { }

  onModuleInit() {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
  }

  async findAll(platformId: number, filter: FilterInvoiceProductDto, page: number, pageSize: number) {
    const customerFilter = {
      productGroups: filter.productGroups,
      productTypeIds: filter.productTypeIds,
      search: filter.search,
      from: filter.from?.toISOString(),
      to: filter.to?.toISOString(),
      shouldBeSentToMisa: filter.shouldBeSentToMisa,
    };
    const getListProductsBody = new GetListProductsRequest({
      platformId,
      filter: customerFilter,
      page,
      pageSize,
    });

    const getListProducts = this.productGrpcClient.getListProducts(getListProductsBody);

    const getListProductsResponse = new GetListProductsResponse(await firstValueFrom(getListProducts));

    const response = getListProductsResponse.result;

    const productIds = response.data.map((product) => product.id);

    const productLogs = await this.invoiceProductsRepository.findProductLogs(platformId, productIds);

    const productLogsMap = new Map(productLogs.map((log) => [log.productId, log]));

    const productsWithLogs = {
      ...response,
      data: response.data.map((product) => ({
        ...product,
        lastUpdateTime: productLogsMap.get(product.id)?.createdAt,
        lastUpdatedById: productLogsMap.get(product.id)?.createdById,
        lastUpdatedByName: productLogsMap.get(product.id)?.createdByName,
      })),
    };

    return productsWithLogs;
  }

  async export(platformId: number, filter: FilterInvoiceProductDto, pageSize: number, offset: number) {
    const products = await this.findAll(platformId, filter, offset / pageSize, pageSize);

    return products.data.map((one) => mapKeys({
      ...one,

      shouldBeSentToMisa: one.shouldBeSentToMisa ? 'Gửi lên Meinvoice' : 'Không gửi lên Meinvoice',
      productGroup: PRODUCT_GROUPS[one.productGroup],
      lastUpdateTime: one.lastUpdateTime ? moment(one.lastUpdateTime).tz(TIMEZONE_VN).format('HH:mm DD/MM/YYYY') : '',
    }, EXPORT_INVOICE_PRODUCTS_MAPPING));
  }

  async updateShouldBeSentToMisa(user: GetUserDto, productId: number, shouldBeSentToMisa: boolean) {
    const { platformId, id: createdById, name: createdByName } = user;
    const getListProductByIdsRequest = new GetListProductByIdsRequest({
      platformId,
      ids: [productId],
    });
    const getListProductByIds = this.productGrpcClient.getListProductByIds(getListProductByIdsRequest);

    const getListProductByIdsResponse = new GetListProductByIdsResponse(await firstValueFrom(getListProductByIds));

    if (getListProductByIdsResponse.products.length === 0) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
    }

    return this.txHost.withTransaction(async () => {
      const updateProductByIdRequest = new UpdateProductByIdRequest({
        platformId,
        productId,
        shouldBeSentToMisa,
      });
      const updateProductById = this.productGrpcClient.updateProductById(updateProductByIdRequest);
      await firstValueFrom(updateProductById);

      return this.invoiceProductsRepository.createInvoiceProductLog(platformId, productId, createdById, createdByName);
    });
  }
}
