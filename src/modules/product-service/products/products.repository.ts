import { Injectable } from '@nestjs/common';
import { Prisma, ProductGroup, ProductServiceProduct } from '@prisma/client';
import { ExpressionBuilder, sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import moment from 'moment-timezone';

import { COMMON_CONSTANT, SortOrder } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { DB, ProductServiceProductCategory, ProductServiceProduct as ProductServiceProductKysely } from '@n-database/kysely/types';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { FilterWithProductCategoryIds } from './dto/filter-product.dto';

type InventorFilterRepoParams = {
  page?: number;
  pageSize?: number;
  productIds?: number[];
  customerGroupId?: number;
  branchId?: number;
  prescriptionItemIds?: number[];
};

@Injectable()
export class ProductRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async transaction(callback: (prisma: PrismaService) => Promise<any>) {
    return this.prismaService.$transaction(callback);
  }

  private withCategories(eb: ExpressionBuilder<DB & { productCategories: ProductServiceProductCategory; }, 'productCategories'>) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceProductCategory as child')
        .select(['child.id', 'child.name', 'child.isActive'])
        .whereRef('child.left', '<=', 'productCategories.left')
        .whereRef('child.right', '>=', 'productCategories.left')
        .orderBy('child.left', SortOrder.ASC),
    ).as('productCategories');
  }

  private withItems(eb: ExpressionBuilder<DB & { products: ProductServiceProductKysely; }, 'products'>) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceCombos as items')
        .leftJoin('productServiceProducts as productItem', 'items.productId', 'productItem.id')
        .leftJoin('productServiceCategories as unit', 'unit.id', 'productItem.uomId')
        .whereRef('items.comboId', '=', 'products.id')
        .where('items.isActive', '=', true)
        .select([
          'productItem.name as productName',
          'productItem.sku as productSku',
          'unit.id as uomId',
          'unit.name as uomName',
          'items.productId as productId',
          'items.quantity as quantity',
          'items.id',
          'items.itemLineId',
          'items.isDefault',
        ])
        .orderBy('items.itemLineId', 'asc')
        .orderBy('items.id', 'asc'),
    ).as('items');
  }

  private withPathologies(eb: ExpressionBuilder<DB & { products: ProductServiceProductKysely; }, 'products'>) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceProductPathologies as productPathologies')
        .leftJoin('productServiceCategories as pathologies', 'pathologies.id', 'productPathologies.pathologyId')
        .whereRef('productPathologies.productId', '=', 'products.id')
        .where('productPathologies.isActive', '=', true)
        .select(['pathologies.id', 'pathologies.name']),
    ).as('pathologies');
  }

  private withBenefits(eb: ExpressionBuilder<DB & { products: ProductServiceProductKysely; }, 'products'>) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceProductBenefits as productBenefits')
        .leftJoin('productServiceCategories as benefits', 'benefits.id', 'productBenefits.benefitId')
        .whereRef('productBenefits.productId', '=', 'products.id')
        .where('productBenefits.isActive', '=', true)
        .select(['benefits.id', 'benefits.name']),
    ).as('benefits');
  }

  private withActiveIngredients(eb: ExpressionBuilder<DB & { products: ProductServiceProductKysely; }, 'products'>) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceProductsOnActiveIngredients as productActiveIngredients')
        .leftJoin('productServiceCategories as activeIngredients', 'activeIngredients.id', 'productActiveIngredients.activeIngredientId')
        .whereRef('productActiveIngredients.productId', '=', 'products.id')
        .select(['activeIngredients.id', 'activeIngredients.name']),
    ).as('activeIngredients');
  }

  private withProductConsumables(eb: ExpressionBuilder<DB & { products: ProductServiceProduct; }, 'products'>) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceProductConsumables as productConsumables')
        .whereRef('productConsumables.productId', '=', 'products.id')
        .orderBy('productConsumables.id', SortOrder.DESC)
        .select((qb) => [
          'productConsumables.id',
          'productConsumables.isActive',
          'productConsumables.startDate',
          'productConsumables.endDate',
          jsonArrayFrom(
            qb.selectFrom('productServiceProductConsumableItems as items')
              .leftJoin('productServiceConsumableTypes as consumableType', 'items.consumableTypeId', 'consumableType.id')
              .leftJoin('productServiceCategories as consumerUnit', 'consumerUnit.id', 'consumableType.consumerUnitId')
              .whereRef('items.consumableId', '=', 'productConsumables.id')
              .select([
                'consumableType.id as consumableTypeId',
                'consumableType.name as consumableTypeName',
                'consumableType.formula as consumableTypeFormula',
                'items.quantity',
                'consumerUnit.id as consumerUnitId',
                'consumerUnit.name as consumerUnitName',
              ]),
          ).as('items'),
        ]),
    ).as('consumables');
  }

  private queryFilter(platformId: number, filter: FilterWithProductCategoryIds, isExport: boolean = false) {
    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    const query = prisma.kysely
      .selectFrom('productServiceProducts as products')
      .where('products.platformId', '=', platformId)
      .$if(filter?.isActive !== undefined, (qb) =>
        qb.where('products.isActive', 'in', filter.isActive))
      .$if(filter?.shouldBeSentToMisa !== undefined, (qb) =>
        qb.where('products.shouldBeSentToMisa', '=', filter.shouldBeSentToMisa))
      .$if(filter?.productGroups && filter?.productGroups.length > 0, (qb) =>
        qb.where(sql<string>`products.group::TEXT`, 'in', filter.productGroups))
      .$if(!!filter.from, (qb) =>
        qb.where('products.createdAt', '>=', filter.from))
      .$if(!!filter.to, (qb) =>
        qb.where('products.createdAt', '<=', filter.to))
      .$if(!!filter?.productCategoryIds && filter?.productCategoryIds.length > 0, (qb) =>
        qb.where('products.categoryId', 'in', filter?.productCategoryIds))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('products.name', 'ilike', `%${filter.search}%`),
          eb('products.sku', 'ilike', `%${filter.search}%`),
        ])))
      .$if(!!filter.productTypeIds && filter.productTypeIds.length > 0, (qb) =>
        qb.where('products.productTypeId', 'in', filter.productTypeIds));

    return query;
  }

  async getListProduct(platformId: number, page: number, pageSize: number, filter: FilterWithProductCategoryIds) {
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset = limit * ((page || COMMON_CONSTANT.DEFAULT_PAGE) - 1);

    return this.queryFilter(platformId, filter)
      .leftJoin('productServiceProductCategory as productCategories', 'productCategories.id', 'products.categoryId') // Needed for withCategories
      .leftJoin('productServiceProductTypes as types', 'types.id', 'products.productTypeId') // relation product type
      .leftJoin('productServiceCategories as categories', 'categories.id', 'products.uomId') // relation categories
      .$if(!!filter.productTypeName, (qb) => qb.where('types.name', 'ilike', `%${filter.productTypeName}%`))
      .select([
        'products.id',
        'products.name',
        'products.sku',
        'products.categoryId',
        'products.productTypeId',
        'products.isActive',
        'products.createdAt',
        'types.color as productTypeColor',
        'types.name as productTypeName',
        'categories.id as uomId',
        'categories.name as uomName',
        'products.commissionUnit',
        'products.group as productGroup',
        'products.shouldBeSentToMisa',
      ])
      .select(({ eb }) => [
        this.withCategories(eb),
      ])
      .orderBy('products.id desc')
      .offset(offset)
      .limit(limit)
      .execute();
  }

  async export(platformId: number, filter: FilterWithProductCategoryIds) {
    return this.queryFilter(platformId, filter, true)
      .leftJoin('productServiceProductCategory as productCategories', 'productCategories.id', 'products.categoryId') // Needed for withCategories
      .leftJoin('productServiceProductTypes as types', 'types.id', 'products.productTypeId') // relation product type
      .leftJoin('productServiceCategories as categories', 'categories.id', 'products.uomId') // relation categories
      .leftJoin('productServiceCategories as dosageUnit', 'dosageUnit.id', 'products.dosageUnitId')
      .leftJoin('productServiceCategories as brand', 'brand.id', 'products.brandId')
      .leftJoin('productServiceCategories as routine', 'routine.id', 'products.routineId')
      .leftJoin('productServiceCategories as supplier', 'supplier.id', 'products.supplierId')
      .leftJoin('productServiceCategories as distributionChannel', 'distributionChannel.id', 'products.distributionChannelId')
      .leftJoin('productServiceCategories as consumable', 'consumable.id', 'products.consumableId')
      .select([
        'products.sku',
        'products.barcode',
        'products.name',
        'products.accountingName',
        'products.technicalName',
        'products.mobileName',
        'products.printingName',
        'products.usage',
        'products.isVip',
        'products.referenceCode',
        'products.description',
        'products.averageCompletionTime',
        'products.uomId',
        'products.originCountry',
        'products.volume',
        'products.weight',
        'products.shippingWeight',
        'products.packagingSpecification',
        'products.utility',
        'products.estimatedUsageTime',
        'products.usageFrequency',
        'products.unwantedEffectAndCountermeasure',
        'products.ingredient',
        'products.note',
        'products.instruction',
        'products.indication',
        'products.group',
        'products.accumulatedDose',
        // 'products.categoryId',
        'products.productTypeId',
        'products.isActive',
        'products.createdAt',
        'types.name as productTypeName',
        'categories.name as uomName',
        'dosageUnit.name as dosageUnitName',
        'brand.name as brandName',
        'routine.name as routineName',
        'supplier.name as supplierName',
        'products.commissionUnit',
        'products.medicineType',
        'distributionChannel.id as distributionChannelId',
        'distributionChannel.name as distributionChannelName',
        'consumable.id as consumableId',
        'consumable.name as consumableName',
      ])
      .select(({ eb }) => [
        this.withCategories(eb),
        this.withPathologies(eb),
        this.withBenefits(eb),
        this.withActiveIngredients(eb),
      ])
      .orderBy('products.id desc')
      .execute();
  }

  async getTemplate(platformId: number) {
    return this.prismaService.kysely
      .selectFrom('productServiceProducts as products')
      .leftJoin('productServiceProductTypes as types', 'types.id', 'products.productTypeId') // relation product type
      .leftJoin('productServiceCategories as categories', 'categories.id', 'products.uomId') // relation categories
      .leftJoin('productServiceCategories as dosageUnit', 'dosageUnit.id', 'products.dosageUnitId') // relation dosage
      .leftJoin('productServiceCategories as brand', 'brand.id', 'products.brandId') // relation dosage
      .leftJoin('productServiceCategories as routine', 'routine.id', 'products.routineId') // relation routine
      .leftJoin('productServiceCategories as supplier', 'supplier.id', 'products.supplierId')
      .leftJoin('productServiceCategories as distributionChannel', 'distributionChannel.id', 'products.distributionChannelId')
      .where('products.platformId', '=', platformId)
      .where('types.name', 'not ilike', '%combo%')
      .select([
        'products.sku',
        'products.barcode',
        'products.name',
        'products.accountingName',
        'products.technicalName',
        'products.mobileName',
        'products.printingName',
        'products.usage',
        'products.isVip',
        'products.referenceCode',
        'products.uomId',
        sql<string>`concat(categories.id, '-', categories.name)`.as('uomName'),
        sql<string>`concat(dosage_unit.id, '-', dosage_unit.name)`.as('dosageUnitName'),
        sql<string>`CASE 
          WHEN brand.id IS NOT NULL AND brand.name IS NOT NULL 
          THEN concat(brand.id, '-', brand.name) 
          ELSE NULL 
        END`.as('brandName'),
        sql<string>`CASE 
        WHEN routine.id IS NOT NULL AND routine.name IS NOT NULL 
        THEN concat(routine.id, '-', routine.name) 
        ELSE NULL 
      END`.as('routineName'),
        sql<string>`CASE 
        WHEN supplier.id IS NOT NULL AND supplier.name IS NOT NULL 
        THEN concat(supplier.id, '-', supplier.name) 
        ELSE NULL 
      END`.as('supplierName'),
        sql<string>`CASE 
        WHEN distribution_channel.id IS NOT NULL AND distribution_channel.name IS NOT NULL 
        THEN concat(distribution_channel.id, '-', distribution_channel.name) 
        ELSE NULL 
      END`.as('distributionChannelName'),
        'products.originCountry',
        'products.categoryId',
        'products.productTypeId',
        sql<string>`concat(types.id, '-', types.name)`.as('productTypeName'),
        'products.averageCompletionTime',
        'products.description',
        'products.volume',
        'products.weight',
        'products.shippingWeight',
        'products.packagingSpecification',
        'products.utility',
        'products.estimatedUsageTime',
        'products.commissionUnit',
        'products.usageFrequency',
        'products.instruction',
        'products.indication',
        'products.unwantedEffectAndCountermeasure',
        'products.ingredient',
        'products.note',
        'products.group',
        'products.accumulatedDose',
      ])
      .limit(COMMON_CONSTANT.DEFAULT_LIMIT_RECORD)
      .execute();
  }

  async count(platformId: number, filter: FilterWithProductCategoryIds): Promise<number> {
    const record = await this.queryFilter(platformId, filter)
      .$if(!!filter.productTypeName, (qb) =>
        qb.leftJoin('productServiceProductTypes as types', 'types.id', 'products.productTypeId')
          .where('types.name', 'ilike', `%${filter.productTypeName}%`))
      .select('products.id').execute();

    return record.length;
  }

  async create(
    productCreateInput: Prisma.ProductServiceProductUncheckedCreateInput,
    items: Prisma.ProductServiceComboUncheckedCreateWithoutProductInput[],
    pathologyIds: number[],
    benefitIds: number[],
    activeIngredientIds: number[],
    consumableItems: Prisma.ProductServiceProductConsumableUncheckedCreateWithoutProductInput[],
  ): Promise<ProductServiceProduct> {
    const createParams: Prisma.ProductServiceProductUncheckedCreateInput = {
      ...productCreateInput,
      ...(items.length && {
        items: {
          create: items,
        },
      }),
      ...(pathologyIds.length && {
        productServiceProductPathology: {
          create: pathologyIds.map((id) => ({ platformId: productCreateInput.platformId, pathologyId: id })),
        },
      }),
      ...(benefitIds.length && {
        productServiceProductBenefit: {
          create: benefitIds.map((id) => ({ platformId: productCreateInput.platformId, benefitId: id })),
        },
      }),
      ...(activeIngredientIds.length && {
        activeIngredients: {
          create: activeIngredientIds.map((id) => ({ platformId: productCreateInput.platformId, activeIngredientId: id })),
        },
      }),
      ...(consumableItems.length && {
        consumables: {
          create: consumableItems,
        },
      }),
    };

    return this.txHost.tx.productServiceProduct.create({ data: createParams });
  }

  async updateSku(platformId: number, id: number, sku: string) {
    return this.txHost.tx.productServiceProduct.update({
      where: { id, platformId },
      data: { sku },
    });
  }

  async update(
    id: number,
    platformId: number,
    dataInput: Prisma.ProductServiceProductUncheckedUpdateInput,
    items: Prisma.ProductServiceComboUncheckedCreateWithoutProductInput[],
    pathologyIds?: number[],
    benefitIds?: number[],
    activeIngredientIds?: number[],
  ): Promise<ProductServiceProduct> {
    const relevantMetadata = [
      this.prismaService.productServicePrice,
      this.prismaService.productServiceCommission,
      this.prismaService.productServiceLoyaltyPoint,
    ];

    const [updatedProduct] = await this.prismaService.$transaction([
      this.prismaService.productServiceProduct.update({
        where: {
          id,
          platformId,
        },
        data: {
          ...dataInput,
          ...(items?.length && {
            items: {
              deleteMany: {
                platformId,
                comboId: id,
              },
              create: items,
            },
          }),
          ...(pathologyIds?.length >= 0 && {
            productServiceProductPathology: {
              deleteMany: {
                platformId,
                productId: id,
              },
              create: pathologyIds.map((pathologyId) => ({ platformId, pathologyId })),
            },
          }),
          ...(benefitIds?.length >= 0 && {
            productServiceProductBenefit: {
              deleteMany: {
                platformId,
                productId: id,
              },
              create: benefitIds.map((benefitId) => ({ platformId, benefitId })),
            },
          }),
          ...(activeIngredientIds?.length >= 0 && {
            activeIngredients: {
              deleteMany: {
                platformId,
                productId: id,
              },
              create: activeIngredientIds.map((activeIngredientId) => ({ platformId, activeIngredientId })),
            },
          }),
        },
      }),
      ...(dataInput.isActive === false
        ? relevantMetadata.map((item: any) => item.updateMany({
          where: {
            platformId,
            productId: id,
            isActive: true,
          },
          data: { isActive: false },
        }))
        : []),
    ]);
    return updatedProduct;
  }

  getProductById(platformId: number, id: number) {
    return this.prismaService.kysely.selectFrom('productServiceProducts as products')
      .leftJoin('productServiceProductCategory as productCategories', 'productCategories.id', 'products.categoryId') // Needed for withCategories
      .leftJoin('productServiceProductTypes as types', 'types.id', 'products.productTypeId') // relation product type
      .leftJoin('productServiceCategories as categories', 'categories.id', 'products.uomId') // relation categories
      .leftJoin('productServiceCategories as dosageUnit', 'dosageUnit.id', 'products.dosageUnitId')
      .leftJoin('productServiceCategories as brand', 'brand.id', 'products.brandId')
      .leftJoin('productServiceCategories as routine', 'routine.id', 'products.routineId')
      .leftJoin('productServiceCategories as supplier', 'supplier.id', 'products.supplierId')
      .leftJoin('productServiceCategories as distributionChannel', 'distributionChannel.id', 'products.distributionChannelId')
      .leftJoin('productServiceConsumableTypes as consumable', 'consumable.id', 'products.consumableId')
      .select([
        'types.color as productTypeColor',
        'types.name as productTypeName',
        'categories.name as uomName',
        'dosageUnit.name as dosageUnitName',
        'brand.name as brandName',
        'routine.name as routineName',
        'supplier.name as supplierName',
        'products.commissionUnit',
        'distributionChannel.name as distributionChannelName',
        'consumable.name as consumableName',
      ])
      .selectAll('products')
      .select(({ eb }) => [
        this.withCategories(eb),
        this.withItems(eb),
        this.withPathologies(eb),
        this.withBenefits(eb),
        this.withActiveIngredients(eb),
        this.withProductConsumables(eb),
      ])
      .where('products.id', '=', id)
      .where('products.platformId', '=', platformId)
      .executeTakeFirst();
  }

  getProductBySku(sku: string) {
    return this.prismaService.productServiceProduct.findFirst({
      where: {
        ...allRecordsCondition,
        sku: String(sku),
      },
      select: {
        id: true,
        name: true,
        group: true,
        productType: {
          select: {
            name: true,
            color: true,
          },
        },
      },
    });
  }

  async checkSkuExistence(platformId: number, sku: string): Promise<boolean> {
    const product = await this.txHost.tx.productServiceProduct.findFirst({
      where: {
        platformId,
        sku,
        ...allRecordsCondition,
      },
      select: {
        id: true,
      },
    });

    return !!product;
  }

  async inventory(platformId: number, filter: InventorFilterRepoParams) {
    const limit = filter.pageSize;
    const offset = limit * (filter.page - 1);

    return this.prismaReplicaService.kysely.selectFrom('productServicePrices as prices')
      .leftJoin('productServiceProducts as products', 'products.id', 'prices.productId')
      .leftJoin('productServiceCategories as uoms', 'uoms.id', 'products.uomId')
      .leftJoin('productServiceCategories as dosageUnits', 'dosageUnits.id', 'products.dosageUnitId')
      .leftJoin('productServiceCategories as branches', 'branches.id', 'prices.branchId')
      .leftJoin('productServiceCategories as customerGroups', 'customerGroups.id', 'prices.customerGroupId')
      .leftJoin('productServiceProductTypes as productTypes', 'productTypes.id', 'products.productTypeId')
      .leftJoin('productServiceVat as vat', 'vat.id', 'prices.vatId')
      .leftJoin(
        'productServicePrescriptionProducts as prescriptionProducts',
        (join) => join
          .onRef('prescriptionProducts.productId', '=', 'products.id')
          .on('prescriptionProducts.branchId', '=', filter.branchId),
      )
      .select(({ eb }) => [
        'uoms.id as uomId',
        'uoms.name as uomName',
        'products.id as id',
        'products.name as name',
        'products.sku as sku',
        'products.instruction as instruction',
        'products.usage as usage',
        'products.note as note',
        'products.group as productGroup',
        'products.dosageUnitId as dosageUnitId',
        'dosageUnits.name as dosageUnitName',
        'productTypes.id as productTypeId',
        'productTypes.name as productTypeName',
        'prices.id as priceId',
        'prices.originalPrice as originalPrice',
        'prices.sellingPrice',
        'customerGroups.id as groupId',
        'customerGroups.name as groupName',
        'customerGroups.color as groupColor',
        'branches.id as branchId',
        'branches.name as branchName',
        'branches.color as branchColor',
        'vat.id as vatId',
        'vat.name as vatName',
        'vat.rate as vatRate',
        'prescriptionProducts.isActive as isActivePrescriptionProduct',

        jsonArrayFrom(
          eb.selectFrom('productServiceCombos as psc')
            .leftJoin('productServiceProducts as psp', 'psp.id', 'psc.productId')
            .leftJoin('productServicePrescriptionProducts as pspp', (join) =>
              join.onRef('pspp.productId', '=', 'psp.id')
                .on('pspp.branchId', '=', filter.branchId))
            .whereRef('psc.comboId', '=', 'products.id')
            .distinctOn('psp.id')
            .select([
              'psp.id as productId',
              'psp.name as productName',
              'psp.sku as productSku',
              'pspp.isActive as isActivePrescriptionProduct',
            ]),
        ).$notNull().as('items'),
      ])
      .select(({ eb }) => jsonArrayFrom(eb.selectFrom('productServiceCombos as combos')
        .leftJoin('productServiceProducts as product', 'product.id', 'combos.productId')
        .leftJoin('productServicePrescriptionProducts as pspp', (join) =>
          join.onRef('pspp.productId', '=', 'product.id')
            .on('pspp.branchId', '=', filter.branchId))
        .selectAll('combos')
        .select(['product.name as productName', 'product.sku as sku', 'pspp.isActive as isActivePrescriptionProduct'])
        .whereRef('combos.comboId', '=', 'prices.productId')
        .where('product.isActive', '=', true)
        .where('combos.isActive', '=', true)
        .orderBy('combos.itemLineId', 'asc')
        .orderBy('combos.id', 'asc')).as('items'))
      // Filter by branchId
      .$if(!!filter.branchId, (qb) =>
        qb.where('prices.branchId', '=', filter.branchId))
      // Filter by customerGroupId
      .$if(!!filter.customerGroupId, (qb) =>
        qb.where('prices.customerGroupId', '=', filter.customerGroupId))
      // Filter by search
      .$if(!!filter.productIds && filter.productIds.length > 0, (qb) =>
        qb.where('products.id', 'in', filter.productIds))
      .$if(!!filter.prescriptionItemIds && filter.prescriptionItemIds.length > 0, (qb) =>
        qb.where('products.id', 'in', filter.prescriptionItemIds))
      .where('products.platformId', '=', platformId)
      .where(sql<string>`products.group::TEXT`, '!=', ProductGroup.MEDICAL_SUPPLIES)
      .where('prices.isActive', '=', true)
      // current date is between start date and end date
      .where('prices.start', '<=', moment.tz(TIMEZONE_VN).toDate())
      .where((eb) =>
        eb.or([
          eb('prices.end', 'is', null),
          eb('prices.end', '>=', moment.tz(TIMEZONE_VN).endOf('day').toDate()),
        ]))
      .distinctOn('products.id')
      .$if(!!offset, (qb) =>
        qb.offset(offset))
      .$if(!!limit, (qb) =>
        qb.limit(limit))
      .execute();
  }

  async checkComboProductIdsExistence(platformId: number, comboProductIds: number[]) {
    const products = await this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        id: {
          in: comboProductIds,
        },
        ...allRecordsCondition,
      },
      select: {
        id: true,
      },
    });

    return products.length === comboProductIds.length;
  }

  async getProductsBySku(platformId: number, skus: string[]) {
    return this.prismaService.productServiceProduct.findMany({
      select: {
        id: true,
        sku: true,
        name: true,
        unitMeasurement: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      where: {
        platformId,
        sku: {
          in: skus,
        },
      },
    });
  }

  async findProductByNameOrSku(platformId: number, search: string) {
    return this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        OR: [
          {
            name: {
              startsWith: search,
              mode: 'insensitive',
            },
          },
          {
            sku: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        sku: true,
      },
    });
  }

  async findListProductsByComboIds(platformId: number, comboIds: number[]) {
    return this.prismaService.kysely.selectFrom('productServiceCombos as combos')
      .leftJoin('productServiceProducts as products', 'combos.productId', 'products.id')
      .leftJoin('productServiceProducts as comboProducts', 'combos.comboId', 'comboProducts.id')
      .select([
        'products.id as productId',
        'products.name as productName',
        'comboProducts.id as comboId',
        'comboProducts.name as comboName',
        'combos.quantity as quantity',
      ])
      .where('products.platformId', '=', platformId)
      .where('combos.comboId', 'in', comboIds)
      .execute();
  }

  async getListServiceProductByProductIds(platformId: number, productIds: number[], includeItems = false) {
    return this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        id: {
          in: productIds,
        },
        productType: {
          name: {
            contains: 'dịch vụ',
            mode: 'insensitive',
          },
        },
      },
      include: {
        items: includeItems && {
          include: {
            item: true,
          },
          where: {
            isActive: true,
            product: {
              isActive: true,
            },
          },
          orderBy: [
            {
              itemLineId: SortOrder.ASC,
            },
            {
              id: SortOrder.ASC,
            },
          ],
        },
      },
    });
  }

  async getListProductByIds(platformId: number, ids: number[]) {
    return this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        id: { in: ids },
        ...allRecordsCondition,
      },
      include: {
        productType: true,
        unitMeasurement: true,
        dosageUnit: true,
        prescriptionProducts: true,
      },
    });
  }

  async getActiveProductIds(platformId: number) {
    return this.prismaService.productServiceProduct.findMany({
      where: { platformId },
      select: {
        id: true,
      },
    });
  }

  async findAll(platformId: number, filter: FilterWithProductCategoryIds) {
    return this.queryFilter(platformId, filter, true)
      .leftJoin('productServiceProductCategory as productCategories', 'productCategories.id', 'products.categoryId')
      .leftJoin('productServiceProductTypes as types', 'types.id', 'products.productTypeId')
      .leftJoin('productServiceCategories as categories', 'categories.id', 'products.uomId')
      .leftJoin('productServiceCategories as brands', 'brands.id', 'products.brandId')
      .$if(!!filter.productTypeName, (qb) => qb.where('types.name', 'ilike', `%${filter.productTypeName}%`))
      .select([
        'products.id',
        'products.name',
        'products.sku',
        'products.categoryId',
        'products.productTypeId',
        'products.packagingSpecificationNumber',
        'products.isActive',
        'products.createdAt',
        'types.color as productTypeColor',
        'types.name as productTypeName',
        'categories.id as uomId',
        'categories.name as uomName',
        'products.commissionUnit',
        'brands.id as brandId',
        'brands.name as brandName',
      ])
      .select(({ eb }) => [
        this.withCategories(eb),
      ])
      .orderBy('products.id desc')
      .execute();
  }

  async findProductsBySkus(platformId: number, skus: string[]) {
    return this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        sku: {
          in: skus,
        },
      },
    });
  }

  async findProductsByActiveIngredientIds(platformId: number, activeIngredientIds: number[]) {
    const result = await this.prismaService.kysely
      .selectFrom('productServiceProducts as products')
      .innerJoin('productServiceProductsOnActiveIngredients as activeIngredients', 'activeIngredients.productId', 'products.id')
      .innerJoin('productServiceCategories as activeIngredient', 'activeIngredient.id', 'activeIngredients.activeIngredientId')
      .where('products.platformId', '=', platformId)
      .where('products.accumulatedDose', 'is not', null)
      .where('activeIngredient.isActive', '=', true)
      .$if(activeIngredientIds && activeIngredientIds.length > 0, (qb) => qb.where('activeIngredients.activeIngredientId', 'in', activeIngredientIds))
      .selectAll('products')
      .select([
        'activeIngredients.activeIngredientId as activeIngredientId',
      ])
      .execute();

    return result.map((item) => ({
      ...item,
      accumulatedDose: Number(item.accumulatedDose || 0),
    }));
  }

  async getComboProductWithItems(platformId: number, productIds: number[]) {
    return this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        id: { in: productIds },
      },
      include: {
        items: true,
      },
    });
  }

  async updateShouldBeSentToMisa(platformId: number, productId: number, shouldBeSentToMisa: boolean) {
    return this.txHost.tx.productServiceProduct.update({
      where: { id: productId, platformId },
      data: { shouldBeSentToMisa },
    });
  }

  async findProductsByGroups(platformId: number, groups: ProductGroup[]) {
    return this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        group: {
          in: groups,
        },
      },
      select: {
        id: true,
        name: true,
        sku: true,
        unitMeasurement: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async getTotalConsumptionUnitsByProductIds(platformId: number, productIds: number[]) {
    return this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        id: {
          in: productIds,
        },
      },
      select: {
        id: true,
        totalConsumptionUnit: true,
      },
    });
  }
}
