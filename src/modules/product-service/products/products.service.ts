/* eslint-disable no-restricted-syntax */
import {
  COMMON_CONSTANT, Errors, ProductTypeNames, ValidateConst,
} from '@n-constants';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { redisTopics } from '@n-constants/redis-topic.constant';
import { BaseException } from '@n-exceptions';
import {
  GetProductStockQuantitiesRequest,
  GetProductStockQuantitiesResponse,
  SearchByBarcodeRequest, SearchByBarcodeResponse,
} from '@n-protos/gen/src/protos/warehouse-services_pb';
import { convertIsoToSKU, makePaginationResponse } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc, ClientProxy } from '@nestjs/microservices';
import {
  CategoryType, ProductGroup, ProductServiceProduct,
} from '@prisma/client';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { CategoriesRepository } from '../categories/categories.repository';
import { ConsumableTypesRepository } from '../consumable-types/consumable-types.repository';
import { PrescriptionProductRepository } from '../prescription-product/prescription-product.repository';
import { ProductCategoryRepository } from '../product-categories/product-categories.repository';
import { ProductPriceRepository } from '../product-prices/product-price.repository';
import { ProductTypeRepository } from '../product-types/product-types.repository';
import { CreateProductDto, CreateProductParams } from './dto/create-product.dto';
import { UpdateProductEventDto } from './dto/event.dto';
import { FilterProductParams, InventorFilterParams } from './dto/filter-product.dto';
import { ProductInfoParms } from './dto/get-product-info.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductRepository } from './products.repository';

@Injectable()
export class ProductService implements OnModuleInit {
  private warehouseGrpcClient;

  constructor(
    private readonly productRepository: ProductRepository,
    private readonly productTypeRepository: ProductTypeRepository,
    private readonly productCategoryRepository: ProductCategoryRepository,
    private readonly consumableTypesRepository: ConsumableTypesRepository,
    private readonly categoryRepository: CategoriesRepository,
    private readonly productPriceRepository: ProductPriceRepository,
    private readonly prescriptionProductRepository: PrescriptionProductRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject(InjectTokens.PRODUCT_SERVICE) private readonly redisClient: ClientProxy,
    @Inject('WAREHOUSE_GRPC_SERVICE') private readonly warehouseGrpc: ClientGrpc,

  ) { }

  onModuleInit() {
    this.warehouseGrpcClient = this.warehouseGrpc.getService('WarehouseServices');
  }

  async create(platformId: number, data: CreateProductDto) {
    const {
      items, pathologyIds, benefitIds, activeIngredientIds, consumableItems, ...rest
    } = data;
    let newSku = '';

    rest.sku = rest.sku?.toString();

    // check sku exist before create
    if (rest.sku && rest.sku.length > 0) {
      rest.sku = rest.sku.trim();
      if (rest.sku.length > ValidateConst.CODE.maxLength ||
        rest.sku.length < ValidateConst.OLD_CODE.minLength) {
        throw new BaseException(Errors.PRODUCT.SKU_INVALID);
      }
      const skuExist = await this.productRepository.checkSkuExistence(platformId, rest.sku);

      if (skuExist) {
        throw new BaseException(Errors.PRODUCT.SKU_EXIST);
      }
      newSku = rest.sku; // Assign valid SKU
    }

    // check product type exist
    const productTypeExist = await this.productTypeRepository.getById(platformId, data.productTypeId);
    if (!productTypeExist) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_TYPE_NOT_FOUND);
    }

    if (rest.categoryId) {
      // check product category exist
      const productCategoryExist = await this.productCategoryRepository.checkCategoryExists(data.categoryId, platformId);
      if (!productCategoryExist) {
        throw new BaseException(Errors.PRODUCT.CATEGORY_NOT_FOUND);
      }
    }

    // check uom exits
    const uomExist = await this.categoryRepository.checkCategoriesExistence(
      [rest.uomId],
      platformId,
      CategoryType.unit_of_measurement,
    );
    if (!uomExist) {
      throw new BaseException(Errors.PRODUCT.UOM_NOT_FOUND);
    }

    // Check dosage unit exist
    const dosageUnitExist = await this.categoryRepository.checkCategoriesExistence(
      [rest.dosageUnitId],
      platformId,
      CategoryType.dosage_unit,
    );
    if (!dosageUnitExist) {
      throw new BaseException(Errors.PRODUCT.DOSAGE_UNIT_NOT_FOUND);
    }

    if (rest.brandId) {
      const brandExist = await this.categoryRepository.checkCategoriesExistence(
        [rest.brandId],
        platformId,
        CategoryType.brand,
      );
      if (!brandExist) {
        throw new BaseException(Errors.PRODUCT.BRAND_NOT_FOUND);
      }
    }

    if (rest.routineId) {
      // Check routine exist
      const routineExist = await this.categoryRepository.checkCategoriesExistence(
        [rest.routineId],
        platformId,
        CategoryType.routine,
      );
      if (!routineExist) {
        throw new BaseException(Errors.PRODUCT.ROUTINE_NOT_FOUND);
      }
    }

    if (rest.supplierId) {
      const supplierExist = await this.categoryRepository.checkCategoriesExistence(
        [rest.supplierId],
        platformId,
        CategoryType.supplier,
      );
      if (!supplierExist) {
        throw new BaseException(Errors.PRODUCT.SUPPLIER_NOT_FOUND);
      }
    }

    if (pathologyIds && pathologyIds.length > 0) {
      await this.categoryRepository.checkCategoriesExistence(
        pathologyIds,
        platformId,
        CategoryType.product_pathology,
      );
    }

    if (benefitIds && benefitIds.length > 0) {
      await this.categoryRepository.checkCategoriesExistence(
        benefitIds,
        platformId,
        CategoryType.product_benefit,
      );
    }

    if (activeIngredientIds && activeIngredientIds.length > 0) {
      await this.categoryRepository.checkCategoriesExistence(
        activeIngredientIds,
        platformId,
        CategoryType.product_active_ingredient,
      );
    }

    if (rest.consumableId) {
      const consumableExist = await this.consumableTypesRepository.checkExistence(
        platformId,
        [rest.consumableId],
      );
      if (!consumableExist) {
        throw new BaseException(Errors.PRODUCT.CONSUMABLE_TYPE_NOT_FOUND);
      }
    }

    if (rest.distributionChannelId) {
      const distributionChannelExist = await this.categoryRepository.checkCategoriesExistence(
        [rest.distributionChannelId],
        platformId,
        CategoryType.product_distribution_channel,
      );
      if (!distributionChannelExist) {
        throw new BaseException(Errors.PRODUCT.DISTRIBUTION_CHANNEL_NOT_FOUND);
      }
    }

    if (productTypeExist.name === ProductTypeNames.COMBO_PRODUCT || productTypeExist.name === ProductTypeNames.COMBO_SERVICE) {
      // If product is combo
      if (items && items?.length) {
        // check product items exist
        const productIds = items.map((item) => item.productId);
        const productsExist = await this.productRepository.checkComboProductIdsExistence(platformId, productIds);
        if (!productsExist) {
          throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
        }
      }
    }

    if (rest.group === ProductGroup.MEDICINE && !rest.medicineType) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_MEDICINE_TYPE_REQUIRED);
    }

    if (!!rest.group && rest.group !== ProductGroup.MEDICINE) {
      rest.medicineType = null;
    }

    if (consumableItems && consumableItems?.length) {
      const consumableTypeIds = [...new Set(consumableItems.flatMap((consumable) =>
        consumable.items.map((item) => item.consumableTypeId)))];

      const consumableTypeExist = await this.consumableTypesRepository.checkExistence(platformId, consumableTypeIds);
      if (!consumableTypeExist) {
        throw new BaseException(Errors.PRODUCT.CONSUMABLE_TYPE_NOT_FOUND);
      }
    }

    return this.txHost.withTransaction(async () => {
      const createdProduct = await this.productRepository.create(
        {
          ...rest,
          // eslint-disable-next-line no-extra-boolean-cast
          sku: !!newSku ? newSku : undefined,
          platformId,
        },
        items?.map((item) => ({ ...item, platformId })) ?? [],
        pathologyIds ?? [],
        benefitIds ?? [],
        activeIngredientIds ?? [],
        consumableItems?.map((consumable) => ({
          platformId,
          startDate: consumable.startDate,
          endDate: consumable.endDate,
          items: {
            create: consumable.items.map((item) => ({
              consumableTypeId: item.consumableTypeId,
              quantity: item.quantity,
            })),
          },
        })) ?? [],
      );

      if (!newSku) {
        newSku = String(createdProduct.id);

        let skuExist = true;

        // Check sku exist
        while (skuExist) {
          skuExist = await this.productRepository.checkSkuExistence(platformId, newSku);
          newSku = `${newSku}0`;
        }

        // update product sku
        await this.productRepository.updateSku(platformId, createdProduct.id, newSku);
      }

      await this.redisClient.emit<string>(redisTopics.UPSERT_PRESCRIPTION_PRODUCT, {
        platformId,
        productId: createdProduct.id,
      });

      return { ...createdProduct, sku: newSku };
    });
  }

  async createMany(platformId: number, data: CreateProductDto[]): Promise<{ successData: CreateProductParams[], errorData: CreateProductParams[] }> {
    const successData = [];
    const errorData = [];

    const productTypes = await this.productTypeRepository.findAll(platformId);
    const productTypeIds = productTypes.map((productType) => productType.id);

    // eslint-disable-next-line no-restricted-syntax
    for await (const item of data) {
      try {
        if (!item.name) {
          throw new BaseException(Errors.PRODUCT.REQUIRED_FIELD('name'));
        }
        if (!item.group || ![ProductGroup.MEDICINE, ProductGroup.OTHER, ProductGroup.SERVICE, ProductGroup.MEDICAL_SUPPLIES].includes(item.group)) {
          throw new BaseException(Errors.PRODUCT.REQUIRED_FIELD('group'));
        }

        if (!item.productTypeId || !productTypeIds.includes(item.productTypeId)) {
          throw new BaseException(Errors.PRODUCT.REQUIRED_FIELD('productTypeId'));
        }
        const productTypeExist = await this.productTypeRepository.getById(platformId, item.productTypeId);
        if (productTypeExist.name.toLowerCase().includes('combo')) {
          throw new BaseException(Errors.PRODUCT.CANNOT_IMPORT_COMBO_PRODUCT);
        }

        if (item.group === ProductGroup.MEDICINE && !item.medicineType) {
          throw new BaseException(Errors.PRODUCT.PRODUCT_MEDICINE_TYPE_REQUIRED);
        }

        const createdProduct = await this.create(platformId, {
          imageUrl: item?.imageUrl,
          sku: item?.sku ?? undefined,
          name: item?.name,
          technicalName: item?.technicalName,
          mobileName: item?.mobileName,
          usage: item?.usage,
          isVip: item?.isVip,
          accountingName: item?.accountingName,
          referenceCode: item?.referenceCode,
          description: item?.description,
          categoryId: item?.categoryId,
          productTypeId: item?.productTypeId,
          averageCompletionTime: item?.averageCompletionTime,
          uomId: item?.uomId,
          dosageUnitId: item?.dosageUnitId,
          brandId: item?.brandId,
          routineId: item?.routineId,
          supplierId: item?.supplierId,
          originCountry: item?.originCountry,
          volume: item?.volume,
          weight: item?.weight,
          shippingWeight: item?.shippingWeight,
          packagingSpecification: item?.packagingSpecification,
          utility: item?.utility,
          estimatedUsageTime: item?.estimatedUsageTime,
          usageFrequency: item?.usageFrequency,
          instruction: item?.instruction,
          indication: item?.indication,
          unwantedEffectAndCountermeasure: item?.unwantedEffectAndCountermeasure,
          ingredient: item?.ingredient,
          note: item?.note,
          isActive: item?.isActive,
          group: item?.group,
          commissionUnit: item?.commissionUnit ?? 'NONE',
          distributionChannelId: item?.distributionChannelId,
          pathologyIds: item?.pathologyIds,
          benefitIds: item?.benefitIds,
          activeIngredientIds: item?.activeIngredientIds,
          accumulatedDose: item?.accumulatedDose,
          medicineType: item?.medicineType,
          consumableId: item?.consumableId,
        });

        const successProduct = await this.productRepository.getProductById(platformId, createdProduct.id);

        successData.push(successProduct);
      } catch (error) {
        errorData.push({
          ...item,
          errorMessage: error?.response?.message,
        });
      }
    }

    return { successData, errorData };
  }

  private async generateSku(platformId: number): Promise<string> {
    const { SKU_PREFIX } = COMMON_CONSTANT;
    const timestamp = new Date().toISOString();
    const sku = convertIsoToSKU(SKU_PREFIX, timestamp);

    // check sku exist
    const skuExist = await this.productRepository.checkSkuExistence(platformId, sku);
    if (skuExist) {
      throw new BaseException(Errors.PRODUCT.SKU_EXIST);
    }

    return sku;
  }

  async findAll(platformId: number, page: number, pageSize: number, filter: FilterProductParams) {
    if (moment(filter.from).isAfter(filter.to)) {
      throw new BaseException(Errors.INVALID_INPUT);
    }

    // Take all lower level categories
    let productCategoryIds: number[];
    if (filter.productCategoryId) {
      productCategoryIds = await this.productCategoryRepository.findAllDescendantCategoriesByParentId(platformId, [filter.productCategoryId]);
    }

    const count = await this.productRepository.count(platformId, { ...filter, productCategoryIds });
    const listProduct = await this.productRepository.getListProduct(platformId, page, pageSize, { ...filter, productCategoryIds });

    return makePaginationResponse(listProduct, page, pageSize, count);
  }

  async export(platformId: number, filter: FilterProductParams) {
    // Take all lower level categories
    let productCategoryIds: number[];
    if (filter.productCategoryId) {
      productCategoryIds = await this.productCategoryRepository.findAllDescendantCategoriesByParentId(platformId, [filter.productCategoryId]);
    }

    return this.productRepository.export(platformId, { ...filter, productCategoryIds });
  }

  async findOne(platformId: number, id: number) {
    const product = await this.productRepository.getProductById(platformId, id);

    if (!product) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
    }

    return product;
  }

  async update(id: number, platformId: number, data: UpdateProductDto) {
    const {
      pathologyIds, benefitIds, activeIngredientIds, consumableItems, updateConsumables, items, uomId, dosageUnitId, ...rest
    } = data;
    rest.consumableId = data.consumableId ? data.consumableId : null;
    rest.categoryId = data.categoryId ? data.categoryId : null;
    rest.routineId = data.routineId ? data.routineId : null;
    rest.distributionChannelId = data.distributionChannelId ? data.distributionChannelId : null;
    rest.distributionChannelId = data.distributionChannelId ? data.supplierId : null;

    const product = await this.productRepository.getProductById(platformId, id);

    if (!product) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
    } else if (data.sku && data.sku !== product.sku) {
      const skuExist = await this.productRepository.checkSkuExistence(platformId, data.sku);
      if (skuExist) {
        throw new BaseException(Errors.PRODUCT.SKU_EXIST);
      }
    }

    if (product.productTypeName === ProductTypeNames.COMBO_PRODUCT || product.productTypeName === ProductTypeNames.COMBO_SERVICE) {
      // If product is combo
      if (items && items?.length) {
        // check product items exist
        const productIds = items.map((item) => item.productId);
        const productsExist = await this.productRepository.checkComboProductIdsExistence(platformId, productIds);
        if (!productsExist) {
          throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
        }
      }
    }

    if (product.productTypeName === ProductTypeNames.COMBO_PRODUCT || product.productTypeName === ProductTypeNames.COMBO_SERVICE) {
      // If product is combo
      if (items && items?.length) {
        // check product items exist
        const productIds = items.map((item) => item.productId);
        const productsExist = await this.productRepository.checkComboProductIdsExistence(platformId, productIds);
        if (!productsExist) {
          throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
        }
      }
    }

    if (!!rest.group && rest.group !== ProductGroup.MEDICINE) {
      rest.medicineType = null;
    }

    return this.txHost.withTransaction(async () => {
      let updateProduct: ProductServiceProduct;

      try {
        updateProduct = await this.productRepository.update(
          id,
          platformId,
          rest,
          items?.map((item) => ({ ...item, platformId })) ?? [],
          pathologyIds,
          benefitIds,
          activeIngredientIds,
        );
      } catch {
        throw new BaseException(Errors.PRODUCT.PRODUCT_UPDATE_FAILED);
      }

      if (consumableItems?.length) {
        for (const item of consumableItems) {
          const consumable = await this.txHost.tx.productServiceProductConsumable.create({
            data: {
              productId: id,
              platformId,
              startDate: item.startDate,
              endDate: item.endDate,
            },
          });

          await this.txHost.tx.productServiceProductConsumableItem.createMany({
            data: item.items.map((detail) => ({
              consumableId: consumable.id,
              consumableTypeId: detail.consumableTypeId,
              quantity: detail.quantity,
            })),
          });
        }
      }

      if (updateConsumables?.length) {
        for (const consumable of updateConsumables) {
          await this.txHost.tx.productServiceProductConsumable.update({
            where: {
              id: consumable.id,
              productId: id,
            },
            data: {
              isActive: consumable.isActive,
            },
          });
        }
      }

      if (data.isActive && data.isActive !== product.isActive) {
        await this.prescriptionProductRepository.updateIsActiveByProductId(id, data.isActive);
      }

      if (data.name || data.sku || data.uomId) {
        const updatedProduct = await this.productRepository.getProductById(platformId, id);

        const updateProductEventBody: UpdateProductEventDto = {
          productId: updatedProduct.id,
          productName: updatedProduct.name,
          sku: updatedProduct.sku,
          uomId: updatedProduct.uomId,
          uomName: updatedProduct.uomName,
        };

        this.redisClient.emit<string>(redisTopics.UPDATE_PRODUCT, updateProductEventBody);
      }

      return updateProduct;
    });
  }

  async getTemplate(platformId: number) {
    const products = await this.productRepository.getTemplate(platformId);
    const unitMeasurements = await this.categoryRepository.getForTemplate(platformId, CategoryType.unit_of_measurement);
    const dosageUnits = await this.categoryRepository.getForTemplate(platformId, CategoryType.dosage_unit);
    const brands = await this.categoryRepository.getForTemplate(platformId, CategoryType.brand);
    const routines = await this.categoryRepository.getForTemplate(platformId, CategoryType.routine);
    const suppliers = await this.categoryRepository.getForTemplate(platformId, CategoryType.supplier);
    const distributionChannels = await this.categoryRepository.getForTemplate(platformId, CategoryType.product_distribution_channel);
    const activeIngredients = await this.categoryRepository.getForTemplate(platformId, CategoryType.product_active_ingredient);
    const consumables = await this.consumableTypesRepository.findAll(platformId, {
      isActive: true,
    });

    const productTypes = await this.productTypeRepository.getForTemplate(platformId);
    const productCategories = await this.productCategoryRepository.getForTemplate(platformId);

    return {
      products,
      unitMeasurements,
      dosageUnits,
      brands,
      productTypes,
      productCategories,
      routines,
      suppliers,
      distributionChannels,
      activeIngredients,
      consumables,
    };
  }

  async inventory(platformId: number, filter: InventorFilterParams, options?: {
    onlyProductHavingQuantityStock?: boolean,
  }) {
    let productIds: number[] = [];
    if (filter.search) {
      productIds = await this.searchProductByNameOrBarcode(platformId, {
        warehouseId: filter.warehouseId,
        branchId: filter.branchId,
        search: filter.search,
      });
      productIds = [...new Set(productIds)];

      if (productIds.length !== 0) {
        const isAvailablePrices = await this.productPriceRepository.findByProductIds(platformId, productIds, [filter.branchId]);

        if (isAvailablePrices.length === 0) {
          return {
            messageWhenEmpty: 'Sản phẩm chưa có giá bán tại chi nhánh này',
          };
        }
      } else {
        return {
          messageWhenEmpty: 'Sản phẩm không tồn tại trong hệ thống',
        };
      }
    }

    const barcodeStockRequest = new GetProductStockQuantitiesRequest({
      platformId,
      warehouseId: filter.warehouseId,
      stockZoneId: filter.stockZoneId,
      productIds,
    });

    const barcodeStocks: { warehouseId: number, stockZoneId: number, productId: number, quantity: number }[] = [];

    try {
      const barcodeStockResponse = new GetProductStockQuantitiesResponse(await firstValueFrom(this.warehouseGrpcClient.getProductStockQuantities(barcodeStockRequest)));

      barcodeStocks.push(...barcodeStockResponse.barcodeStocks.map((stock) => ({
        warehouseId: stock.warehouseId,
        stockZoneId: stock.stockZoneId,
        productId: stock.productId,
        quantity: stock.quantity,
      })));
    } catch {
      throw new BaseException(Errors.DEFAULT);
    }

    const listPriceProducts = await this.productRepository.inventory(platformId, {
      branchId: filter.branchId,
      customerGroupId: filter.customerGroupId,
      productIds,
      prescriptionItemIds: filter.prescriptionItemIds,
    });

    const listPriceProductWithQuantity = listPriceProducts.map((product) => {
      if (product.productTypeName === ProductTypeNames.SERVICE
        || product.productTypeName === ProductTypeNames.COMBO_SERVICE
        || product.productTypeName === ProductTypeNames.NON_PHYSICAL
      ) {
        return product;
      }

      const barcodeStock = barcodeStocks.find((stock) => stock.productId === product.id);
      return {
        ...product,
        availableQuantity: barcodeStock?.quantity,
        physicalQuantity: barcodeStock?.quantity,
      };
    }).filter((product: any) => {
      switch (options?.onlyProductHavingQuantityStock) {
        case true:
          return product.availableQuantity !== undefined ||
            product.productTypeName === ProductTypeNames.SERVICE ||
            product.productTypeName === ProductTypeNames.COMBO_SERVICE ||
            product.productTypeName === ProductTypeNames.NON_PHYSICAL;
        case false:
          return true;
        default:
          return true;
      }
    })
      .slice(filter.pageSize * (filter.page - 1), filter.pageSize);

    return makePaginationResponse(listPriceProductWithQuantity, filter.page, filter.pageSize, 0);
  }

  private async searchProductByNameOrBarcode(platformId: number, filter: { warehouseId: number, branchId: number, search: string }) {
    const productIds = [];
    let barcodes = [];
    // Search by barcode
    const searchByBarcodeRequest = new SearchByBarcodeRequest({
      platformId,
      barcode: filter.search,
      warehouseId: filter.warehouseId,
    });

    try {
      const searchByBarcodeResponse = new SearchByBarcodeResponse(await firstValueFrom(this.warehouseGrpcClient.searchByBarcode(searchByBarcodeRequest)));
      barcodes = searchByBarcodeResponse.barcodes;
    } catch {
      throw new BaseException(Errors.DEFAULT);
    }

    // Search by product name or sku
    const searchByProductNameOrSku = await this.productRepository.findProductByNameOrSku(platformId, filter.search);

    if (barcodes.length !== 0) productIds.push(...barcodes.map((barcode) => barcode.productId));
    if (searchByProductNameOrSku.length !== 0) productIds.push(...searchByProductNameOrSku.map((product) => product.id));

    return productIds;
  }

  async getProductsBySku(platformId: number, data: ProductInfoParms[]) {
    const products = await this.productRepository.getProductsBySku(platformId, data.map((product) => product.sku));

    const productsMap = new Map<string, number>();
    data.forEach((product) => {
      productsMap.set(product.sku, product.quantity);
    });

    return products.map((product) => ({
      ...product,
      quantity: productsMap.get(product.sku),
    }));
  }

  async getListProductsByComboIds(platformId: number, comboIds: number[]) {
    return this.productRepository.findListProductsByComboIds(platformId, comboIds);
  }

  async getListServiceProductByProductIds(platformId: number, productIds: number[]) {
    const data = await this.productRepository.getListServiceProductByProductIds(platformId, productIds, true);

    const comboProducts = data.filter((product) => product.items.length > 0);
    const singleProducts = data.filter((product) => product.items.length === 0);
    return {
      comboIds: comboProducts.map((product) => ({
        id: product.id,
        items: product.items.map((item) => ({
          id: item.productId,
          name: item.item.name,
          sku: item.item.sku,
          quantity: item.quantity,
          isDefault: item.isDefault,
          itemLineId: item.itemLineId,
        })),
      })),
      singleIds: singleProducts.map((product) => product.id),
    };
  }

  async getListProductByIds(platformId: number, ids: number[]) {
    return this.productRepository.getListProductByIds(platformId, ids);
  }

  async getListProductWithCategoryIdsByIds(platformId: number, ids: number[]) {
    const products = await this.productRepository.getListProductByIds(platformId, ids);
    const productCategoryIds = products.map((product) => product.categoryId).filter((categoryId) => categoryId !== null);
    const productCategories = await Promise.all(productCategoryIds.map((productCategoryId) => this.productCategoryRepository.findAllParentCategoriesById(platformId, productCategoryId)));

    return products.map((product) => {
      const category = productCategories.find((item) => item.id === product.categoryId);
      return {
        ...product,
        categoryIds: [...(category?.allParentIds || []), product.categoryId],
      };
    });
  }

  async getProductBySku(sku: string) {
    return this.productRepository.getProductBySku(sku);
  }

  async getListActiveProductId(platformId: number) {
    const products = await this.productRepository.getActiveProductIds(platformId);
    return products.map((product) => product.id);
  }

  async getListProductPhysicalAndComboPhysical(platformId: number) {
    const productTypes = await this.productTypeRepository.findAll(platformId);
    const physicalProductTypeIds = productTypes.filter(
      (productType) => productType.name === ProductTypeNames.PRODUCT
        || productType.name === ProductTypeNames.COMBO_PRODUCT,
    ).map((productType) => productType.id);

    return this.productRepository.findAll(platformId, {
      productTypeIds: physicalProductTypeIds,
      productCategoryIds: [],
      isActive: [true, false],
    });
  }

  async getProductsBySkus(platformId: number, skus: string[]) {
    return this.productRepository.findProductsBySkus(platformId, skus);
  }

  async getListProductByActiveIngredientIds(platformId: number, activeIngredientIds: number[]) {
    return this.productRepository.findProductsByActiveIngredientIds(platformId, activeIngredientIds);
  }

  async updateShouldBeSentToMisa(platformId: number, productId: number, shouldBeSentToMisa: boolean) {
    return this.productRepository.updateShouldBeSentToMisa(platformId, productId, shouldBeSentToMisa);
  }

  async getProductsByGroups(platformId: number, groups: ProductGroup[]) {
    return this.productRepository.findProductsByGroups(platformId, groups);
  }

  async getTotalConsumptionUnitsByProductIds(platformId: number, productIds: number[]) {
    return this.productRepository.getTotalConsumptionUnitsByProductIds(platformId, productIds);
  }
}
