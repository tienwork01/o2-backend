import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import type { ProductGroup } from '@prisma/client';
import { LoyaltyPointService } from './loyalty-points/loyalty-points.service';
import { ProductService } from './products/products.service';
import { ProductCategoriesService } from './product-categories/product-categories.service';
import { ProductPriceService } from './product-prices/product-price.service';
import { VatService } from './vat/vat.service';
import { PrescriptionProductService } from './prescription-product/prescription-product.service';
import { FilterProductParams } from './products/dto/filter-product.dto';

@Controller()
export class ProductServiceGrpcController {
  constructor(
    private readonly loyaltyPointService: LoyaltyPointService,
    private readonly productService: ProductService,
    private readonly productCategoriesService: ProductCategoriesService,
    private readonly productPriceService: ProductPriceService,
    private readonly vatService: VatService,
    private readonly prescriptionProductService: PrescriptionProductService,
  ) { }

  @GrpcMethod('ProductServices', 'getCalculatedLoyaltyPoints')
  async getCalculatedLoyaltyPointsGrpc(
    data: {
      platformId: number,
      items: {
        productId: number,
        quantity: number,
        price: number,
      }[],
      tierId: number,
    },
  ) {
    const result = await this.loyaltyPointService.getCalculatedLoyaltyPoints(data.platformId, data.items, data.tierId);
    return { total: result };
  }

  @GrpcMethod('ProductServices', 'getListProductsByComboIds')
  async getListProductsByComboIds(
    data: { platformId: number, comboIds: number[] },
  ) {
    const result = await this.productService.getListProductsByComboIds(data.platformId, data.comboIds);

    return { products: result };
  }

  @GrpcMethod('ProductServices', 'findOne')
  async findOne(data: { platformId: number, id: number }) {
    const result = await this.productService.findOne(data.platformId, data.id);
    return { product: result };
  }

  @GrpcMethod('ProductServices', 'getListServiceProductByProductIds')
  async getListServiceProductByProductIds(
    data: { platformId: number, productIds: number[] },
  ) {
    const result = await this.productService.getListServiceProductByProductIds(data.platformId, data.productIds);
    return result;
  }

  @GrpcMethod('ProductServices', 'getListProductByIds')
  async getListProductByIds(
    data: { platformId: number, ids: number[] },
  ) {
    if (!data.ids || data?.ids?.length === 0) return { products: [] };

    const result = await this.productService.getListProductByIds(data.platformId, data.ids);
    return { products: result };
  }

  @GrpcMethod('ProductServices', 'getListProductWithCategoryIdsByIds')
  async getListProductWithCategoryIdsByIds(
    data: { platformId: number, ids: number[] },
  ) {
    const result = await this.productService.getListProductWithCategoryIdsByIds(data.platformId, data.ids);
    return { products: result };
  }

  @GrpcMethod('ProductServices', 'getProductBySku')
  async getProductBySku(data: { sku: string }) {
    const result = await this.productService.getProductBySku(data.sku);
    return { product: result };
  }

  @GrpcMethod('ProductServices', 'findHighestPricesByProductIds')
  async findHighestPricesByProductIds(data: { platformId: number, productIds: number[] }) {
    const result = await this.productPriceService.findHighestPricesByProductIds(data.platformId, data.productIds);
    return { prices: result };
  }

  @GrpcMethod('ProductServices', 'getListProductCategoryByIds')
  async getListProductCategoryByIds(data: { platformId: number, ids: number[] }) {
    const result = await this.productCategoriesService.getListProductCategoryByIds(data.platformId, data.ids);
    return { productCategories: result };
  }

  @GrpcMethod('ProductServices', 'getListVatByIds')
  async getListVatByIds(
    data: { platformId: number, ids: number[] },
  ) {
    const result = await this.vatService.getListVatByIds(data.platformId, data.ids);
    return { vats: result };
  }

  @GrpcMethod('ProductServices', 'getListActiveProductId')
  async getListActiveProductId(data: { platformId: number }) {
    const result = await this.productService.getListActiveProductId(data.platformId);
    return { productIds: result };
  }

  @GrpcMethod('ProductServices', 'getListProductPhysicalAndComboPhysical')
  async getListProductPhysicalAndComboPhysical(data: { platformId: number }) {
    const result = await this.productService.getListProductPhysicalAndComboPhysical(data.platformId);
    return { products: result };
  }

  @GrpcMethod('ProductServices', 'getListProductBySkus')
  async getListProductBySkus(data: { platformId: number, skus: string[] }) {
    const result = await this.productService.getProductsBySkus(data.platformId, data.skus);
    return { products: result };
  }

  @GrpcMethod('ProductServices', 'getListProductByActiveIngredientIds')
  async getListProductByActiveIngredientIds(data: { platformId: number, activeIngredientIds: number[] }) {
    const result = await this.productService.getListProductByActiveIngredientIds(data.platformId, data.activeIngredientIds);
    return { products: result };
  }

  @GrpcMethod('ProductServices', 'getListProductPrescriptionByProductIds')
  async getListProductPrescriptionByProductIds(data: { platformId: number, branchId: number, productIds: number[] }) {
    const result = await this.prescriptionProductService.findAllByProductIdsAndBranchId(data.platformId, data.branchId, data.productIds);
    return { products: result };
  }

  @GrpcMethod('ProductServices', 'getListProducts')
  async getListProducts(data: { platformId: number, filter: FilterProductParams, page: number, pageSize: number }) {
    const customerFilter = {
      ...data.filter,
      from: data.filter.from ? new Date(data.filter.from) : undefined,
      to: data.filter.to ? new Date(data.filter.to) : undefined,
    };
    const result = await this.productService.findAll(data.platformId, data.page, data.pageSize, customerFilter);
    return { result };
  }

  @GrpcMethod('ProductServices', 'updateProductById')
  async updateProductById(data: { platformId: number, productId: number, shouldBeSentToMisa: boolean }) {
    const result = await this.productService.updateShouldBeSentToMisa(data.platformId, data.productId, data.shouldBeSentToMisa);
    return { result };
  }

  @GrpcMethod('ProductServices', 'getListProductPriceByIds')
  async getListProductPriceByIds(data: { platformId: number, ids: number[] }) {
    const result = await this.productPriceService.findByIds(data.platformId, data.ids);
    return { prices: result };
  }

  @GrpcMethod('ProductServices', 'getListProductByGroups')
  async getListProductByGroup(data: { platformId: number, groups: ProductGroup[] }) {
    if (!data.groups.length) {
      return { products: [] };
    }

    const result = await this.productService.getProductsByGroups(data.platformId, data.groups);
    return { products: result };
  }

  @GrpcMethod('ProductServices', 'getTotalConsumptionUnitsByProductIds')
  async getTotalConsumptionUnitsByProductIds(data: { platformId: number, productIds: number[] }) {
    if (!data.productIds || data.productIds.length === 0) {
      return { productConsumptions: [] };
    }

    const result = await this.productService.getTotalConsumptionUnitsByProductIds(data.platformId, data.productIds);
    return {
      productConsumptions: result.map((item) => ({
        productId: item.id,
        totalConsumptionUnit: item.totalConsumptionUnit ?? 0,
      })),
    };
  }
}
