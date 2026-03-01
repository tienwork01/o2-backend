import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  FindCustomerByIdRequest,
  FindCustomerByIdResponse,
  FindCustomersByIdsRequest, FindCustomersByIdsResponse, FindCustomerTiersRequest, FindCustomerTiersResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { firstValueFrom } from 'rxjs';
import {
  GetListProductByIdsRequest, GetListProductByIdsResponse, GetListProductCategoryByIdsRequest, GetListProductCategoryByIdsResponse, GetProductBySkuRequest, GetProductBySkuResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import { BaseException } from '@n-exceptions/exception.filter';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { generateCode, makePaginationResponse } from '@n-utils/common.util';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import { $Enums, CategoryType, PromotionStatus } from '@prisma/client';
import { ProductRepository } from '@n-modules/product-service/products/products.repository';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { GetListOrdersByPromotionIdResponse, GetListOrdersByPromotionIdRequest } from '@n-protos/gen/src/protos/order-services_pb';
import { GetListProductWithCategoryIdsByIdsRequest, GetListProductWithCategoryIdsByIdsResponse } from '../../../protos/gen/src/protos/product-services_pb';
import { UpdatePromotionDto, UpdateSpentAmountInPromotionsDto, UpdateVoucherDto } from './dtos/update-promotion.dto';
import { CreateDraftPromotionDto } from './dtos/create-draft-promotion.dto';
import { PromotionRepository } from './promotion.repository';
import { CategoryRepository } from '../categories/categories.repository';
import { CustomerIdConditionsRepository } from '../customer-id-conditions/customer-id-conditions.repository';
import { Service } from './dtos/service.dto';
import { Repository } from './dtos/repository.dto';
import { FilterPromotionParams } from './dtos/filter-promotion.dto';

@Injectable()
export class PromotionService {
  private customerClient;

  private productClient;

  private orderClient;

  constructor(
    private readonly promotionRepository: PromotionRepository,
    private readonly customerIdConditionsRepository: CustomerIdConditionsRepository,
    private readonly productRepository: ProductRepository,
    private readonly categoriesRepository: CategoryRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @InjectQueue('promotion') private promotionQueue: Queue,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.productClient = this.productGrpc.getService('ProductServices');
    this.orderClient = this.orderGrpc.getService('OrderServices');
  }

  async findAll(platformId: number, filter?: FilterPromotionParams) {
    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE } = filter;
    const data = await this.promotionRepository.findAll(
      platformId,
      filter,
    );

    const count = await this.promotionRepository.countAll(
      platformId,
      filter,
    );

    const paginationResponse = makePaginationResponse(data, page, pageSize, Number(count));

    return paginationResponse;
  }

  async findPromotionById(platformId: number, id: number) {
    return this.promotionRepository.findPromotionById(platformId, id, {
      branchConditions: {
        include: {
          branch: true,
        },
        where: {
          isActive: true,
        },
      },
      customerGroupConditions: {
        include: {
          customerGroup: true,
        },
        where: {
          isActive: true,
        },
      },
      customerTierConditions: {
        where: {
          isActive: true,
        },
      },
      productBrandConditions: {
        include: {
          brand: {
            select: {
              name: true,
            },
          },
        },
        where: {
          isActive: true,
        },
      },
      PromotionServiceProductCategoryCondition: {
        where: {
          isActive: true,
        },
      },
    });
  }

  async createDraftPromotion(platformId: number, data: CreateDraftPromotionDto) {
    return this.promotionRepository.createPromotion(platformId, data);
  }

  async updatePromotion(user: GetUserDto, promotionId: number, data: UpdatePromotionDto) {
    const {
      branchIds, customerType, customerGroupIds, customerTierIds, createdCustomerIds, deletedCustomerIds, deletedVoucherIds,
      productConditionType, productBrandIds, productCategoryIds, createdProductIds, deletedProductIds, vouchers, ...rest
    } = data;

    const { platformId } = user;

    const foundPromotion = await this.findPromotionById(platformId, promotionId);

    if (!foundPromotion) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
    }

    await this.validatePromotionCode(platformId, promotionId, rest.code);

    rest.code ||= foundPromotion.code || generateCode(COMMON_CONSTANT.PROMOTION_CODE_PREFIX);

    const result = await this.txHost.withTransaction(async () => {
      const updatedPromotion = await this.promotionRepository.updatePromotion(platformId, promotionId, {
        ...rest,
        isActive: true,
      });

      if (branchIds) {
        await this.updateBranchConditions(platformId, promotionId, branchIds);
      }

      await this.updateCustomerConditions(platformId, promotionId, user, customerType, {
        customerGroupIds,
        customerTierIds,
        createdCustomerIds,
        deletedCustomerIds,
      });

      await this.updateProductConditions(platformId, promotionId, user, productConditionType, {
        productBrandIds,
        productCategoryIds,
        createdProductIds,
        deletedProductIds,
      });

      await this.updateVouchers(platformId, promotionId, updatedPromotion.code, vouchers, deletedVoucherIds);

      return updatedPromotion;
    });

    if (result.promotionStatus !== PromotionStatus.DRAFT) {
      if (rest.startDate) {
        const job = await this.promotionQueue.getJob(`promotion-start-${promotionId}`);
        if (job) {
          await job.remove();
        }
        await this.promotionQueue.add(
          'updatePromotionStatus',
          {
            platformId, promotionId, status: PromotionStatus.ACTIVE,
          },
          {
            jobId: `promotion-start-${promotionId}`,
            delay: new Date(rest.startDate).getTime() - Date.now(),
          },
        );
      }

      if (rest.endDate) {
        const job = await this.promotionQueue.getJob(`promotion-end-${promotionId}`);
        if (job) {
          await job.remove();
        }
        await this.promotionQueue.add(
          'updatePromotionStatus',
          {
            platformId, promotionId, status: PromotionStatus.DONE,
          },
          {
            jobId: `promotion-end-${promotionId}`,
            delay: new Date(rest.endDate).getTime() - Date.now(),
          },
        );
      }
    }
  }

  private async updateBranchConditions(platformId: number, promotionId: number, branchIds: number[]) {
    const foundCategories = await this.categoriesRepository.getCategoriesByIds(platformId, branchIds);
    if (foundCategories.length !== branchIds.length) {
      throw new BaseException(Errors.PROMOTION.SOME_CATEGORIES_NOT_FOUND);
    }

    await this.promotionRepository.deleteBranchConditions(platformId, promotionId);
    await this.promotionRepository.createBranchConditions(platformId, promotionId, branchIds);
  }

  private async updateCustomerConditions(
    platformId: number,
    promotionId: number,
    user: GetUserDto,
    customerType: string,
    {
      customerGroupIds, customerTierIds, createdCustomerIds, deletedCustomerIds,
    }: any,
  ) {
    const { id: userId, name: userName } = user;

    if (customerType === 'ALL') {
      await Promise.all([
        this.promotionRepository.deleteAllCustomerIdConditions(platformId, promotionId),
        this.promotionRepository.deleteCustomerGroupConditions(platformId, promotionId),
        this.promotionRepository.deleteCustomerTierConditions(platformId, promotionId),
      ]);
    }

    if (customerGroupIds && customerType === 'GROUP') {
      const foundCategories = await this.categoriesRepository.getCategoriesByIds(platformId, customerGroupIds);

      if (foundCategories.length !== customerGroupIds.length) {
        throw new BaseException(Errors.PROMOTION.SOME_CATEGORIES_NOT_FOUND);
      }

      await this.promotionRepository.deleteCustomerGroupConditions(platformId, promotionId);

      await Promise.all([
        this.promotionRepository.createCustomerGroupConditions(platformId, promotionId, customerGroupIds),
        this.promotionRepository.deleteAllCustomerIdConditions(platformId, promotionId),
        this.promotionRepository.deleteCustomerTierConditions(platformId, promotionId),
      ]);
    }

    if (customerTierIds && customerType === 'TIER') {
      const findCustomerTiersRequest = new FindCustomerTiersRequest({
        platformId,
        ids: customerTierIds,
      });

      const findCustomerTiers = await this.customerClient.findCustomerTiers(findCustomerTiersRequest);

      const findCustomerTiersResponse = new FindCustomerTiersResponse(await firstValueFrom(findCustomerTiers));

      if (findCustomerTiersResponse.tiers.length !== customerTierIds.length) {
        throw new BaseException(Errors.PROMOTION.SOME_TIERS_NOT_FOUND);
      }

      await this.promotionRepository.deleteCustomerTierConditions(platformId, promotionId);

      const tierData = findCustomerTiersResponse.tiers.map((tier) => ({
        platformId,
        promotionId,
        customerTierId: tier.id,
        customerTierName: tier.name,
      }));

      await Promise.all([
        this.promotionRepository.createCustomerTierConditions(tierData),
        this.promotionRepository.deleteAllCustomerIdConditions(platformId, promotionId),
        this.promotionRepository.deleteCustomerGroupConditions(platformId, promotionId),
      ]);
    }

    if ((createdCustomerIds || deletedCustomerIds) && customerType === 'SPECIFIC') {
      if (createdCustomerIds) {
        const findCustomersRequest = new FindCustomersByIdsRequest({
          platformId,
          customerIds: createdCustomerIds,
        });

        const findCustomers = await this.customerClient.findCustomersByIds(findCustomersRequest);

        const findCustomersResponse = new FindCustomersByIdsResponse(await firstValueFrom(findCustomers));

        if (findCustomersResponse.customers.length !== createdCustomerIds.length) {
          throw new BaseException(Errors.PROMOTION.SOME_CUSTOMERS_NOT_FOUND);
        }

        const customerData = findCustomersResponse.customers.map((customer) => ({
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          platformId,
          promotionId,
          creatorId: userId,
          creatorName: userName,
        }));

        await this.promotionRepository.createCustomerIdConditions(customerData);
      }

      if (deletedCustomerIds) {
        await this.promotionRepository.deleteCustomerIdConditions(platformId, promotionId, deletedCustomerIds);
      }

      await Promise.all([
        this.promotionRepository.deleteCustomerGroupConditions(platformId, promotionId),
        this.promotionRepository.deleteCustomerTierConditions(platformId, promotionId),
      ]);
    }
  }

  private async updateProductConditions(
    platformId: number,
    promotionId: number,
    user: GetUserDto,
    productConditionType: string,
    {
      productBrandIds, productCategoryIds, createdProductIds, deletedProductIds,
    }: any,
  ) {
    const { id: userId, name: userName } = user;

    if (productConditionType === 'ALL') {
      await Promise.all([
        this.promotionRepository.deleteAllProductCategoryConditions(platformId, promotionId),
        this.promotionRepository.deleteAllProductBrandConditions(platformId, promotionId),
        this.promotionRepository.deleteAllProductIdConditions(platformId, promotionId),
      ]);
    }

    if (productBrandIds && productConditionType === 'BRAND') {
      const foundCategories = await this.categoriesRepository.getCategoriesByIds(platformId, productBrandIds);

      if (foundCategories.length !== productBrandIds.length) {
        throw new BaseException(Errors.PROMOTION.SOME_CATEGORIES_NOT_FOUND);
      }

      await this.promotionRepository.deleteAllProductBrandConditions(platformId, promotionId);

      await Promise.all([
        this.promotionRepository.createProductBrandConditions(platformId, promotionId, productBrandIds),
        this.promotionRepository.deleteAllProductCategoryConditions(platformId, promotionId),
        this.promotionRepository.deleteAllProductIdConditions(platformId, promotionId),
      ]);
    }

    if (productCategoryIds && productConditionType === 'CATEGORY') {
      const findProductCategoriesRequest = new GetListProductCategoryByIdsRequest({
        platformId,
        ids: productCategoryIds,
      });

      const findProductCategories = await this.productClient.getListProductCategoryByIds(findProductCategoriesRequest);

      const findProductCategoriesResponse = new GetListProductCategoryByIdsResponse(await firstValueFrom(findProductCategories));

      if (findProductCategoriesResponse.productCategories.length !== productCategoryIds.length) {
        throw new BaseException(Errors.PROMOTION.SOME_CATEGORIES_NOT_FOUND);
      }

      await this.promotionRepository.deleteAllProductCategoryConditions(platformId, promotionId);

      const categoryData = findProductCategoriesResponse.productCategories.map((category) => ({
        platformId,
        promotionId,
        productCategoryId: category.id,
        productCategoryName: category.name,
      }));

      await Promise.all([
        this.promotionRepository.createProductCategoryConditions(categoryData),
        this.promotionRepository.deleteAllProductBrandConditions(platformId, promotionId),
        this.promotionRepository.deleteAllProductIdConditions(platformId, promotionId),
      ]);
    }

    if ((createdProductIds || deletedProductIds) && productConditionType === 'SPECIFIC') {
      if (createdProductIds) {
        const findProductsRequest = new GetListProductByIdsRequest({
          platformId,
          ids: createdProductIds,
        });

        const findProducts = await this.productClient.getListProductByIds(findProductsRequest);

        const findProductsResponse = new GetListProductByIdsResponse(await firstValueFrom(findProducts));

        if (findProductsResponse.products.length !== createdProductIds.length) {
          throw new BaseException(Errors.PROMOTION.SOME_PRODUCTS_NOT_FOUND);
        }

        const productData = findProductsResponse.products.map((product) => ({
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          platformId,
          promotionId,
          creatorId: userId,
          creatorName: userName,
        }));

        await this.promotionRepository.createProductIdConditions(productData);
      }

      if (deletedProductIds) {
        await this.promotionRepository.deleteProductIdConditions(platformId, promotionId, deletedProductIds);
      }

      await Promise.all([
        this.promotionRepository.deleteAllProductBrandConditions(platformId, promotionId),
        this.promotionRepository.deleteAllProductCategoryConditions(platformId, promotionId),
      ]);
    }
  }

  private async updateVouchers(
    platformId: number,
    promotionId: number,
    code: string,
    vouchers?: UpdateVoucherDto[],
    deletedVoucherIds?: number[],
  ) {
    if (vouchers) {
      const findProductsRequest = new GetListProductByIdsRequest({
        platformId,
        ids: vouchers.map((voucher) => voucher.productId),
      });

      const findProducts = this.productClient.getListProductByIds(findProductsRequest);

      const findProductsResponse = new GetListProductByIdsResponse(await firstValueFrom(findProducts));

      const listProductsFromVouchers = vouchers.filter((voucher) => voucher.productId)?.map((voucher) => voucher.productId);

      const listProductsFound = findProductsResponse.products.map((product) => product.id);

      if (listProductsFromVouchers.some((productId) => !listProductsFound.includes(productId))) {
        throw new BaseException(Errors.PROMOTION.SOME_PRODUCTS_NOT_FOUND);
      }

      const vouchersToDelete = [...vouchers?.filter((voucher) => voucher.id)?.map((voucher) => voucher.id) ?? [], ...deletedVoucherIds ?? []];

      if (vouchersToDelete?.length) {
        await this.promotionRepository.deleteVouchers(platformId, vouchersToDelete);
      }

      const createdData = vouchers.map((one) => {
        const { id, ...restVoucher } = one;
        return {
          ...restVoucher,
          platformId,
          promotionId,
          code,
        };
      });

      await this.promotionRepository.createVouchers(createdData);
    }
  }

  async updateSpentAmountInPromotions(platformId: number, data: UpdateSpentAmountInPromotionsDto[]) {
    const foundPromotions = await this.promotionRepository.findPromotionByIds(platformId, data.map((item) => item.promotionId));

    if (foundPromotions.length !== data.length) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
    }

    data.map((item) => {
      const foundPromotion = foundPromotions.find((promotion) => promotion.id === item.promotionId);
      if (!foundPromotion) {
        throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
      }

      if (foundPromotion.budget && foundPromotion.budget - foundPromotion.spentAmount < item.spentAmount) {
        throw new BaseException(Errors.PROMOTION.INSUFFICIENT_BUDGET);
      }
      return null;
    });

    const promises = data.map((item) => this.promotionRepository.updateSpentAmount(
      platformId,
      item.promotionId,
      item.spentAmount,
    ));

    return Promise.all(promises);
  }

  private async validatePromotionCode(platformId: number, promotionId: number, code?: string) {
    if (!code) return;

    const found = await this.promotionRepository.findPromotionByCode(platformId, code);
    if (found.some((promo) => promo.id !== promotionId)) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_CODE_ALREADY_EXISTS);
    }
  }

  async cancelPromotion(platformId: number, promotionId: number) {
    const foundPromotion = await this.findPromotionById(platformId, promotionId);
    if (!foundPromotion) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
    }

    if (foundPromotion.promotionStatus === PromotionStatus.DONE) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_CANNOT_CANCEL);
    }

    return this.promotionRepository.cancelPromotion(platformId, promotionId);
  }

  async validateCustomerAndReturn(platformId: number, customerId: number) {
    try {
      if (!customerId) {
        throw new BaseException(Errors.ORDER.CUSTOMER_NOT_FOUND);
      }

      const findCustomerByIdBody = new FindCustomerByIdRequest({
        platformId,
        customerId,
      });

      const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

      const customer = new FindCustomerByIdResponse(
        await firstValueFrom(findCustomerById),
      );

      if (!customer) {
        throw new BaseException(Errors.ORDER.CUSTOMER_NOT_FOUND);
      }

      return customer;
    } catch {
      throw new BaseException(Errors.ORDER.CUSTOMER_NOT_FOUND);
    }
  }

  async validateBranch(platformId: number, branchId: number) {
    if (!branchId) {
      throw new BaseException(Errors.CATEGORY.INVALID_CATEGORY);
    }

    const branch = await this.categoriesRepository.checkCategoriesExistence([branchId], platformId, CategoryType.branch);
    if (!branch) {
      throw new BaseException(Errors.CATEGORY.INVALID_CATEGORY);
    }
  }

  async validateProductIdsAndReturn(platformId: number, productIds: number[]) {
    try {
      if (productIds.length === 0) {
        throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
      }

      const findProductsByIds = this.productClient.getListProductWithCategoryIdsByIds(new GetListProductWithCategoryIdsByIdsRequest({
        platformId,
        ids: productIds,
      }));

      const products = new GetListProductWithCategoryIdsByIdsResponse(
        await firstValueFrom(findProductsByIds),
      );

      const grpcProductIds = products.products.map((item) => item.id);

      const invalidProductIds = productIds.filter((id) => !grpcProductIds.includes(id));

      if (invalidProductIds.length > 0) {
        throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
      }

      return products;
    } catch {
      throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
    }
  }

  async getPromotionBenefits(params: Service.GetPromotionBenefitsParams): Promise<Service.GetPromotionBenefitsData> {
    const {
      platformId,
      promotionId,
      page = COMMON_CONSTANT.DEFAULT_PAGE,
      pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE,
      productId,
    } = params;

    const promotion = await this.promotionRepository.getPromotionById(platformId, promotionId);
    if (!promotion) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
    }

    let repoPromotionBenefits: Repository.GetPromotionBenefitsData;

    if (promotion.promotionType === 'PRODUCT_QUANTITY') {
      repoPromotionBenefits = await this.promotionRepository.getProductQuantityBenefits({
        platformId,
        promotionId,
        productId,
        page,
        pageSize,
      });
    } else {
      repoPromotionBenefits = await this.promotionRepository.getPromotionBenefits({
        platformId,
        promotionId,
        page,
        pageSize,
      });
    }

    const benefits = this.buildPromotionBenefits(promotion.promotionType, repoPromotionBenefits);

    return {
      platformId,
      promotionId,
      promotionType: promotion.promotionType,
      promotionCode: promotion.code,
      benefits,
      total: repoPromotionBenefits.total,
      totalPage: Math.ceil(repoPromotionBenefits.total / pageSize),
      page: repoPromotionBenefits.page,
      pageSize: repoPromotionBenefits.pageSize,
    };
  }

  buildPromotionBenefits(promotionType: $Enums.PromotionType, promotionBenefitsData: Repository.GetPromotionBenefitsData): Service.GetPromotionBenefitsDataBenefits {
    const { benefits: repoBenefits } = promotionBenefitsData;
    const benefitsData: Service.GetPromotionBenefitsDataBenefits = {
      orderDiscount: null,
      itemsQuantityDiscount: null,
      voucherDiscount: null,
      voucherGift: null,
      giftBasedOnOrder: null,
      giftBasedOnItem: null,
      purchaseQuantityDiscount: null,
    };

    switch (promotionType) {
      case 'ORDER':
        benefitsData.orderDiscount = repoBenefits.map((benefit) => ({
          id: benefit.id,
          minOrderValue: benefit.minAmount,
          maxOrderValue: benefit.maxAmount,
          discountRate: benefit.discountRate.toNumber(),
        }));
        break;

      case 'PRODUCT_QUANTITY':
        benefitsData.itemsQuantityDiscount = repoBenefits.map((benefit) => ({
          id: benefit.id,
          productId: benefit.productId,
          productName: benefit.productName,
          sku: benefit.sku,
          minQuantity: benefit.minQuantity,
          maxQuantity: benefit.maxQuantity,
          discountAmount: benefit.discountAmount || null,
          discountRate: benefit.discountRate?.toNumber() || null,
        }));
        break;

      case 'VOUCHER_DISCOUNT':
        benefitsData.voucherDiscount = repoBenefits.map((benefit) => ({
          id: benefit.id,
          code: benefit.code,
          usageLimit: benefit.usageLimit,
          discountRate: benefit.discountRate.toNumber(),
          maxDiscountAmount: benefit.maxDiscountAmount,
          issueStart: benefit.issueStart,
          issueEnd: benefit.issueEnd,
          usedCount: benefit.usedCount,
        }));
        break;

      case 'VOUCHER_GIFT':
        benefitsData.voucherGift = repoBenefits.map((benefit) => ({
          id: benefit.id,
          code: benefit.code,
          usageLimit: benefit.usageLimit,
          issueStart: benefit.issueStart,
          issueEnd: benefit.issueEnd,
          usedCount: benefit.usedCount,
          giftItems: benefit.gifts.map((gift) => ({
            productId: gift.productId,
            sku: gift.sku,
            quantity: gift.quantity,
          })),
        }));
        break;

      case 'GIFT_BASED_ON_ORDER':
        benefitsData.giftBasedOnOrder = repoBenefits.map((benefit) => ({
          id: benefit.id,
          minOrderValue: benefit.minAmount,
          maxOrderValue: benefit.maxAmount,
          giftItems: benefit.gifts.map((gift) => ({
            productId: gift.productId,
            sku: gift.sku,
            quantity: gift.quantity,
          })),
        }));
        break;

      case 'GIFT_BASED_ON_ITEMS':
        benefitsData.giftBasedOnItem = repoBenefits.map((benefit) => ({
          id: benefit.id,
          // TODO: Should change this to support multiple items
          items: [{
            productId: benefit.productId,
            sku: benefit.sku,
            maxQuantity: benefit.maxQuantity,
            minQuantity: benefit.minQuantity,
          }],
          giftItems: benefit.gifts.map((gift) => ({
            productId: gift.productId,
            sku: gift.sku,
            quantity: gift.quantity,
          })),
        }));
        break;

      case 'PURCHASE_QUANTITY':
        benefitsData.purchaseQuantityDiscount = repoBenefits.map((benefit) => ({
          id: benefit.id,
          minQuantity: benefit.minQuantity,
          maxQuantity: benefit.maxQuantity,
          discountAmount: benefit.discountAmount || null,
          discountRate: benefit.discountRate?.toNumber() || null,
        }));
        break;

      default:
        throw new BaseException(Errors.PROMOTION.PROMOTION_TYPE_NOT_SUPPORTED);
    }

    return benefitsData;
  }

  async getTemplateImportItemsQuantityDiscount(): Promise<Service.GetTemplateImportItemsQuantityDiscountData> {
    return {
      items: [
        {
          sku: '3123',
          skuName: 'Chiếu ánh sáng và điện di (DD)',
          minQuantity: 1,
          maxQuantity: 2,
          unitDiscount: 'VND',
          discountAmount: 10000,
        },
        {
          sku: '3244',
          skuName: 'Chiếu ánh sáng và điện di điều trị mụn',
          minQuantity: 5,
          maxQuantity: null,
          unitDiscount: '%',
          discountAmount: 5,
        },
      ],
    };
  }

  async importItemsQuantityDiscountPromotionBenefits(params: Service.ImportItemsQuantityDiscountPromotionBenefitsParams) {
    const { platformId, promotionId, items } = params;
    const promotion = await this.promotionRepository.getPromotionById(platformId, promotionId);
    if (!promotion) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
    }

    if (promotion.promotionType !== 'PRODUCT_QUANTITY') {
      throw new BaseException(Errors.PROMOTION.PROMOTION_TYPE_NOT_SUPPORTED);
    }

    const resultData = await Promise.all(items.map(async (item) => {
      try {
        // Check maxQuantity is greater than minQuantity
        if (item.maxQuantity && item.minQuantity >= item.maxQuantity) {
          throw new BaseException(Errors.PROMOTION.ITEMS_QUANTITY_DISCOUNT_INVALID_QUANTITY);
        }

        if (!item.sku) {
          throw new BaseException(Errors.PROMOTION.SKU_REQUIRED);
        }

        if (item.unitDiscount === '%') {
          if (item.discountAmount <= 0 || item.discountAmount > 100) {
            throw new BaseException(Errors.PROMOTION.INVALID_DISCOUNT_RATE);
          }
        }

        const getProductBySkuRequest = new GetProductBySkuRequest({
          sku: item.sku,
        });

        const getProductBySku = this.productClient.getProductBySku(getProductBySkuRequest);

        const getProductBySkuResponse = new GetProductBySkuResponse(await firstValueFrom(getProductBySku));

        if (!getProductBySkuResponse.product) {
          throw new BaseException(Errors.PRODUCT.SKU_INVALID);
        }

        return await this.promotionRepository.createItemsQuantityDiscountBenefit({
          platformId,
          promotionId,
          productId: getProductBySkuResponse.product.id,
          sku: item.sku,
          skuName: item.skuName || getProductBySkuResponse.product.name,
          minQuantity: item.minQuantity,
          maxQuantity: item.maxQuantity,
          discountAmount: item.unitDiscount === 'VND' ? item.discountAmount : null,
          discountRate: item.unitDiscount === '%' ? item.discountAmount / 100 : null,
        });
      } catch (error) {
        return {
          ...item,
          errorMessage: error.message,
        };
      }
    }));

    const successData = resultData.filter((result) => !('errorMessage' in result));
    const errorData = resultData.filter((result) => 'errorMessage' in result);

    return {
      successData,
      errorData,
    };
  }

  async updatePromotionStatus(platformId: number, promotionId: number, status: PromotionStatus) {
    const foundPromotion = await this.promotionRepository.getPromotionById(platformId, promotionId);
    if (!foundPromotion) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
    }

    if (foundPromotion.promotionStatus === PromotionStatus.DONE || foundPromotion.promotionStatus === PromotionStatus.CANCELED) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_STATUS_NOT_ALLOWED);
    }

    await this.promotionRepository.updatePromotionStatus(platformId, promotionId, status);
  }

  async findPromotionOrders(platformId: number, promotionId: number, filter: PaginationParamsDto) {
    const foundPromotion = await this.promotionRepository.getPromotionById(platformId, promotionId);
    if (!foundPromotion) {
      throw new BaseException(Errors.PROMOTION.PROMOTION_NOT_FOUND);
    }

    const findOrdersByPromotionIdRequest = this.orderClient.getListOrdersByPromotionId(new GetListOrdersByPromotionIdRequest({
      platformId,
      promotionId,
      promotionType: foundPromotion.promotionType,
      page: filter.page,
      pageSize: filter.pageSize,
    }));

    const findOrdersByPromotionIdResponse = new GetListOrdersByPromotionIdResponse(await firstValueFrom(findOrdersByPromotionIdRequest));

    return makePaginationResponse(findOrdersByPromotionIdResponse.orders, filter.page, filter.pageSize, findOrdersByPromotionIdResponse.total);
  }

  async getListPromotionsByIds(platformId: number, ids: number[]) {
    const foundPromotions = await this.promotionRepository.findPromotionByIds(platformId, ids);
    return foundPromotions;
  }
  
  async findVoucherById(platformId: number, voucherId: number) {
    const foundVoucher = await this.promotionRepository.getVoucherById(platformId, voucherId);
    if (!foundVoucher) {
      throw new BaseException(Errors.PROMOTION.VOUCHER_NOT_FOUND);
    }

    return foundVoucher;
  }

  async updateVoucherStatus(platformId: number, voucherIds: number[], status: boolean) {
    await this.promotionRepository.updateVoucherStatus(platformId, voucherIds, status);
  }

  async updateVoucherExpiration(platformId: number, voucherIds: number[], date: string) {
    await this.promotionRepository.updateVoucherExpiration(platformId, voucherIds, date);
  }

  async getPromotionsByIds(platformId: number, ids: number[]) {
    return await this.promotionRepository.findPromotionByIds(platformId, ids);
  }
}
