import { Inject, Injectable } from '@nestjs/common';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { COMMON_CONSTANT, Errors, UOM } from '@n-constants';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { CategoryType, ProductGroup, Prisma } from '@prisma/client';
import { generateCode } from '@n-utils';
import { ClientGrpc, ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  FindOneRequest, FindOneResponse, GetListProductByIdsRequest, GetListProductByIdsResponse,
  GetListProductPrescriptionByProductIdsRequest,
  GetListProductPrescriptionByProductIdsResponse,
  GetListProductBySkusRequest,
  GetListProductBySkusResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import { FindStaffByIdRequest, FindStaffByIdResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { redisTopics } from '@n-constants/redis-topic.constant';
import { GetProductStocksRequest, GetProductStocksResponse } from '@n-protos/gen/src/protos/warehouse-services_pb';
import { GetIntegratedPrescriptionByReferenceCodeRequest, GetIntegratedPrescriptionByReferenceCodeResponse, UpdateIntegratedPrescriptionItemsRequest } from '@n-protos/gen/src/protos/integration-services_pb';
import { PrescriptionsRepository } from './prescriptions.repository';
import { CreatePrescriptionDto, CreatePrescriptionItemDto } from './dto/create-prescriptions.dto';
import { VisitRepository } from '../visits/visit.repository';
import { CategoryRepository } from '../categories/category.repository';
import { UpdatePrescriptionByVisitIdDto } from './dto/update-prescriptions.dto';
import { VisitMovementRepository } from '../visit-movements/visit-movement.repository';
import { VisitEventPayload } from '../visits-list/dto/event.dto';
// eslint-disable-next-line import/no-cycle
import { ServiceWalletService } from '../service-wallets/service-wallet.service';

const PRESCRIPTION_ACTIONS = {
  CREATE: {
    ACTION: (doctorName: string) => `${doctorName}`,
    ACTION_DETAIL: (branchName: string, warehouseName: string) =>
      `
        Tạo đơn thuốc
        Chi nhánh: ${branchName}
        Kho: ${warehouseName}
      `,
  },
  UPDATE: {
    ACTION: (doctorName: string) => `${doctorName}`,
    ACTION_DETAIL: (detail: string) => detail,
  },
};

@Injectable()
export class PrescriptionsService {
  private productGrpcClient;

  private authGrpcClient;

  private reportGrpcClient;

  private warehouseServiceGrpcClient;

  private integrationServiceGrpcClient;

  constructor(
    private readonly categoriesRepository: CategoryRepository,
    private readonly visitRepository: VisitRepository,
    private readonly visitMovementRepository: VisitMovementRepository,
    private readonly prescriptionsRepository: PrescriptionsRepository,
    private readonly serviceWalletService: ServiceWalletService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject('REPORT_GRPC_SERVICE') private readonly reportGrpc: ClientGrpc,
    @Inject('WAREHOUSE_SERVICE_GRPC_SERVICE') private readonly warehouseServiceGrpc: ClientGrpc,
    @Inject('INTEGRATION_SERVICE_GRPC_SERVICE') private readonly integrationServiceGrpc: ClientGrpc,
    @Inject(InjectTokens.CLINIC_SERVICE) private readonly pubClient: ClientProxy,
  ) { }

  onModuleInit() {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    this.reportGrpcClient = this.reportGrpc.getService('ReportServices');
    this.warehouseServiceGrpcClient = this.warehouseServiceGrpc.getService('WarehouseServices');
    this.integrationServiceGrpcClient = this.integrationServiceGrpc.getService('IntegrationServices');
  }

  async getPrescriptionByVisitId(
    platformId: number,
    visitId: number,
    options?: { checkStock?: boolean; checkPrescriptionProduct?: boolean },
  ) {
    const checkStock = options?.checkStock || false;
    const checkPrescriptionProduct = options?.checkPrescriptionProduct || false;
    const result = await this.prescriptionsRepository.findByVisitId(platformId, visitId, true, true);

    if (!result) {
      return result;
    }

    const productIds = result?.items?.map((item) => item.productId);

    const getListProductIdsBody = new GetListProductByIdsRequest({
      platformId,
      ids: productIds,
    });

    const getListProductIds = this.productGrpcClient.getListProductByIds(getListProductIdsBody);

    const getListProductByIdsResponse = new GetListProductByIdsResponse(await firstValueFrom(getListProductIds));

    const prescription = {
      ...result,
      items: result?.items?.map((item) => {
        const product = getListProductByIdsResponse?.products?.find((one) => one.id === item.productId);
        return {
          ...item,
          group: product?.group,
          technicalName: product?.technicalName,
          dosageUnit: product?.dosageUnit,
          typeName: product?.productType.name,
          medicineType: product?.medicineType,
        };
      }),
    };

    const visit = await this.visitRepository.getOne(platformId, visitId);

    if (!visit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    const visitMovements = await this.visitMovementRepository.getListVisitMovementsByVisitId(platformId, visitId);

    const isVisitOnGoing = visitMovements.some((movement) => movement.isActive);

    const getIntegratedPrescriptionByReferenceCodeRequest = new GetIntegratedPrescriptionByReferenceCodeRequest({
      platformId,
      referenceCode: prescription.code,
    });

    const getIntegratedPrescriptionByReferenceCodeResponse = new GetIntegratedPrescriptionByReferenceCodeResponse(
      await firstValueFrom(this.integrationServiceGrpcClient.getIntegratedPrescriptionByReferenceCode(getIntegratedPrescriptionByReferenceCodeRequest)),
    );

    // Enrich components.options with isActivePrescriptionProduct by looking up products via SKU
    if (checkPrescriptionProduct) try {
      const componentSkus: string[] = [];
      prescription.items?.forEach((item) => {
        if (item?.components && Array.isArray(item.components)) {
          (item.components as any[]).forEach((component: any) => {
            if (component?.options && Array.isArray(component.options)) {
              component.options.forEach((option: any) => {
                if (option?.sku) {
                  componentSkus.push(option.sku);
                }
              });
            }
          });
        }
      });

      const uniqueSkus = Array.from(new Set(componentSkus.filter((s) => !!s)));

      let skuToProductId = new Map<string, number>();
      if (uniqueSkus.length > 0) {
        const getListProductBySkusBody = new GetListProductBySkusRequest({
          platformId,
          skus: uniqueSkus,
        });
        const getListProductBySkus = this.productGrpcClient.getListProductBySkus(getListProductBySkusBody);
        const getListProductBySkusResponse = new GetListProductBySkusResponse(await firstValueFrom(getListProductBySkus));
        skuToProductId = new Map((getListProductBySkusResponse?.products || []).map((p) => [p.sku, p.id]));
      }

      const optionProductIds: number[] = [];
      prescription.items?.forEach((item) => {
        if (item?.components && Array.isArray(item.components)) {
          (item.components as any[]).forEach((component: any) => {
            if (component?.options && Array.isArray(component.options)) {
              component.options.forEach((option: any) => {
                const pid = option?.productId ?? (option?.sku ? skuToProductId.get(option.sku) : undefined);
                if (typeof pid === 'number') {
                  optionProductIds.push(pid);
                }
              });
            }
          });
        }
      });

      const uniqueOptionProductIds = Array.from(new Set(optionProductIds));

      let prescriptionProductMap = new Map<number, { isActive: boolean }>();
      if (uniqueOptionProductIds.length > 0 && visit?.branchId) {
        const getListProductPrescriptionByProductIdsBody = new GetListProductPrescriptionByProductIdsRequest({
          platformId,
          branchId: visit.branchId,
          productIds: uniqueOptionProductIds,
        });
        const getListProductPrescriptionByProductIds = this.productGrpcClient.getListProductPrescriptionByProductIds(getListProductPrescriptionByProductIdsBody);
        const { products: prescriptionProducts } = new GetListProductPrescriptionByProductIdsResponse(await firstValueFrom(getListProductPrescriptionByProductIds));
        prescriptionProductMap = new Map((prescriptionProducts || []).map((p) => [p.productId, { isActive: p.isActive }]));
      }

      // Apply mapping to components options
      if (prescription.items && prescription.items.length > 0) {
        prescription.items = prescription.items.map((item) => ({
          ...item,
          components: Array.isArray(item.components)
            ? item.components.map((component: any) => ({
              ...component,
              options: Array.isArray(component.options)
                ? component.options.map((option: any) => {
                  const pid = option?.productId ?? (option?.sku ? skuToProductId.get(option.sku) : undefined);
                  const isActivePrescriptionProduct = typeof pid === 'number' ? prescriptionProductMap.get(pid)?.isActive : undefined;
                  return {
                    ...option,
                    isActivePrescriptionProduct,
                  };
                })
                : [],
            }))
            : [],
        }));
      }
    } catch (e) {
      // If explicitly checking prescription product status, propagate error; otherwise, ignore enrichment errors
      if (checkPrescriptionProduct) {
        throw new BaseException(Errors.DEFAULT);
      }
    }

    if (isVisitOnGoing && checkStock) {
      const getProductStocksRequest = new GetProductStocksRequest({
        platformId,
        productIds,
        warehouseId: prescription.warehouseId,
      });

      const getProductStocks = this.warehouseServiceGrpcClient.getProductStocks(getProductStocksRequest);

      const { productStocks } = new GetProductStocksResponse(await firstValueFrom(getProductStocks));

      const prescriptionWithAvailableQuantity = {
        ...prescription,
        items: prescription.items.map((item) => ({
          ...item,
          availableQuantity: productStocks.find((stock) => stock.productId === item.productId)?.availableQuantity,
        })),
      };

      return {
        ...prescriptionWithAvailableQuantity,
        integrationCode: getIntegratedPrescriptionByReferenceCodeResponse?.result?.code,
      };
    }

    return {
      ...prescription,
      integrationCode: getIntegratedPrescriptionByReferenceCodeResponse?.result?.code,
    };
  }

  async getPrescriptionByVisitIdV2(platformId: number, visitId: number) {
    const visit = await this.visitRepository.getOne(platformId, visitId);

    if (!visit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    const result = await this.prescriptionsRepository.findByVisitId(platformId, visitId, true, true);

    if (!result) {
      return result;
    }

    const componentProductIds: number[] = [];
    if (result?.items) {
      result.items.forEach((item) => {
        if (item.components && Array.isArray(item.components)) {
          (item.components as any[]).forEach((component: any) => {
            if (component?.options && Array.isArray(component.options)) {
              component.options.forEach((option: any) => {
                if (option?.productId && typeof option.productId === 'number') {
                  componentProductIds.push(option.productId);
                }
              });
            }
          });
        }
      });
    }

    const productIds = result?.items?.map((item) => item.productId);

    const allProductIds = [...(productIds || []), ...componentProductIds].filter(
      (id, index, arr) => id !== undefined && id !== null && arr.indexOf(id) === index,
    );

    if (allProductIds.length === 0 || productIds.length === 0) {
      return result;
    }

    const getListProductIdsBody = new GetListProductByIdsRequest({
      platformId,
      ids: productIds,
    });

    const getListProductIds = this.productGrpcClient.getListProductByIds(getListProductIdsBody);

    const getListProductByIdsResponse = new GetListProductByIdsResponse(await firstValueFrom(getListProductIds));

    const getListProductPrescriptionByProductIdsBody = new GetListProductPrescriptionByProductIdsRequest({
      platformId,
      branchId: visit.branchId,
      productIds: allProductIds,
    });

    const getListProductPrescriptionByProductIds = this.productGrpcClient.getListProductPrescriptionByProductIds(getListProductPrescriptionByProductIdsBody);

    const { products: prescriptionProducts } = new GetListProductPrescriptionByProductIdsResponse(await firstValueFrom(getListProductPrescriptionByProductIds));

    const productMap = new Map(getListProductByIdsResponse.products.map(p => [p.id, p]));

    const prescriptionProductMap = new Map(
      (prescriptionProducts || []).map((p) => [p.productId, p])
    );

    const prescription = {
      ...result,
      items: result?.items?.map((item) => {
        const product = productMap.get(item.productId);
        return {
          ...item,
          group: product?.group,
          technicalName: product?.technicalName,
          dosageUnit: product?.dosageUnit,
          typeName: product?.productType.name,
          medicineType: product?.medicineType,
          components: Array.isArray(item.components)
            ? item.components.map((component: any) => ({
              ...component,
              options: Array.isArray(component.options)
                ? component.options.map((option: any) => ({
                  ...option,
                  productId: option.productId,
                  isActivePrescriptionProduct: prescriptionProductMap.get(option.productId)?.isActive,
                }))
                : [],
            }))
            : [],
        };
      }),
    };

    const visitMovements = await this.visitMovementRepository.getListVisitMovementsByVisitId(platformId, visitId);

    const isVisitOnGoing = visitMovements.some((movement) => movement.isActive);

    const getIntegratedPrescriptionByReferenceCodeRequest = new GetIntegratedPrescriptionByReferenceCodeRequest({
      platformId,
      referenceCode: prescription.code,
    });

    const getIntegratedPrescriptionByReferenceCodeResponse = new GetIntegratedPrescriptionByReferenceCodeResponse(
      await firstValueFrom(this.integrationServiceGrpcClient.getIntegratedPrescriptionByReferenceCode(getIntegratedPrescriptionByReferenceCodeRequest)),
    );

    if (isVisitOnGoing) {
      const getProductStocksRequest = new GetProductStocksRequest({
        platformId,
        productIds,
        warehouseId: prescription.warehouseId,
      });

      const getProductStocks = this.warehouseServiceGrpcClient.getProductStocks(getProductStocksRequest);

      const { productStocks } = new GetProductStocksResponse(await firstValueFrom(getProductStocks));


      const productStocksMap = new Map(
        (productStocks || []).map((p) => [p.productId, p])
      );


      const prescriptionWithAvailableQuantity = {
        ...prescription,
        items: prescription.items.map((item) => ({
          ...item,
          availableQuantity: productStocksMap?.get(item.productId)?.availableQuantity,
        })),
      };

      return {
        ...prescriptionWithAvailableQuantity,
        integrationCode: getIntegratedPrescriptionByReferenceCodeResponse?.result?.code,
      };
    }

    return {
      ...prescription,
      integrationCode: getIntegratedPrescriptionByReferenceCodeResponse?.result?.code,
    };
  }

  async createPrescription(user: GetUserDto, prescription: CreatePrescriptionDto, hasPermission: boolean = false) {
    const { platformId } = user;
    const { items, ...rest } = prescription;

    const findVisitById = await this.visitRepository.getOne(platformId, rest.visitId);

    if (!findVisitById) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    const branchExistence = await this.categoriesRepository.findCategoryById(
      rest.branchId,
      platformId,
      CategoryType.branch,
    );

    if (!branchExistence) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const warehouseExistence = await this.categoriesRepository.findCategoryById(
      rest.warehouseId,
      platformId,
      CategoryType.warehouse,
    );

    if (!warehouseExistence) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    if (rest.customerGroupId) {
      const groupExistence = await this.categoriesRepository.checkCategoriesExistence(
        [rest.customerGroupId],
        platformId,
        CategoryType.customer_group,
      );

      if (!groupExistence) {
        throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
      }
    }

    const findPrescriptionByVisitId = await this.prescriptionsRepository.findByVisitId(
      platformId,
      rest.visitId,
    );

    if (findPrescriptionByVisitId) {
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.PRESCRIPTION_EXISTED);
    }

    const { PRESCRIPTION_CODE_PREFIX } = COMMON_CONSTANT;

    const prescriptionCode = generateCode(PRESCRIPTION_CODE_PREFIX);

    let result = null;
    let totalEstimatedPrice = 0;
    if (hasPermission) {
      const listItems = items.map((item) => {
        totalEstimatedPrice += item.sellingPrice * item.quantity;
        return ({
          ...item,
          platformId,
          components: Array.isArray(item.components)
            ? item.components as unknown as Prisma.InputJsonObject
            : [],
        });
      });

      result = await this.prescriptionsRepository.createPrescriptionAndPrescriptionItems(
        {
          ...rest,
          platformId,
          totalEstimatedPrice,
          code: prescriptionCode,
          integrationBaseCode: Date.now().toString(36).slice(-7),
        },
        listItems,
      );
    } else {
      result = await this.prescriptionsRepository.createPrescriptionAndPrescriptionItems(
        {
          ...rest,
          platformId,
          totalEstimatedPrice,
          code: prescriptionCode,
          integrationBaseCode: Date.now().toString(36).slice(-7),
        },
      );
    }

    await this.prescriptionsRepository.createPrescriptionHistory({
      platformId,
      visitId: rest.visitId,
      action: PRESCRIPTION_ACTIONS.CREATE.ACTION(user.name),
      actionDetail: PRESCRIPTION_ACTIONS.CREATE.ACTION_DETAIL(branchExistence?.name, warehouseExistence?.name),
    });

    return result;
  }

  async updatePrescription(
    user: GetUserDto,
    visitId: number,
    data: UpdatePrescriptionByVisitIdDto,
    isUpdate: boolean = false,
  ) {
    const findPrescriptionById = await this.prescriptionsRepository.findByVisitId(
      user.platformId,
      visitId,
      true,
    );

    if (!findPrescriptionById) {
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.PRESCRIPTION_NOT_FOUND);
    }

    const { items, ...rest } = data;

    const visit = await this.visitRepository.getOne(user.platformId, visitId);
    if (!visit) throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);

    const visitMovements = await this.visitMovementRepository.getListVisitMovementsByVisitId(
      user.platformId,
      visitId,
    );

    const isVisitOnGoing = visitMovements.some(m => m.isActive);
    if (!isVisitOnGoing && !isUpdate) {
      throw new BaseException(Errors.CLINIC.VISIT_ALREADY_ENDED);
    }

    /** ------------------ Xử lý logic createdBy ------------------ **/
    let prescriptionData: any = { ...rest };
    let staffData;

    if (!findPrescriptionById.createdById) {
      const getStaffByIdBody = new FindStaffByIdRequest({
        platformId: user.platformId,
        staffIds: [user.id],
      });

      const getStaffById = this.authGrpcClient.findStaffById(getStaffByIdBody);
      const { staffs } = new FindStaffByIdResponse(await firstValueFrom(getStaffById));

      const isDoctor = staffs?.[0]?.staffTitles?.some(title =>
        title.toLowerCase().includes('bác sĩ'),
      );

      if (isDoctor) {
        prescriptionData = {
          ...prescriptionData,
          createdById: user.id,
          createdByName: user.name,
        };

        staffData = {
          staffId: staffs[0].staffId,
          staffName: staffs[0].staffName,
          staffLegalName: staffs[0].staffLegalName,
        };
      }
    }

    // if (!findPrescriptionById.createdById || items.length === 0) {
    //   const getStaffByIdBody = new FindStaffByIdRequest({
    //     platformId: user.platformId,
    //     staffIds: [user.id],
    //   });

    //   const getStaffById = this.authGrpcClient.findStaffById(getStaffByIdBody);

    //   const { staffs } = new FindStaffByIdResponse(await firstValueFrom(getStaffById));

    //   const isDoctor = staffs?.[0]?.staffTitles?.some((title) =>
    //     title.toLowerCase().includes('bác sĩ'));

    //   if (isDoctor) {
    //     prescriptionData = {
    //       ...rest,
    //       createdById: user.id,
    //       createdByName: user.name,
    //     };

    //     if (items.length === 0) {
    //       prescriptionData.createdById = null;
    //       prescriptionData.createdByName = null;
    //     }

    //     if (!findPrescriptionById.createdById) {
    //       staffData = {
    //         staffId: staffs[0].staffId,
    //         staffName: staffs[0].staffName,
    //         staffLegalName: staffs[0].staffLegalName,
    //       };
    //     }
    //   }
    // }

    /** ------------------ Ghi nhận history ------------------ **/
    const updatePrescriptionContent: string[] = [];

    if (data.branchId !== findPrescriptionById.branchId) {
      updatePrescriptionContent.push(`Sửa chi nhánh: ${data.branchId}`);
    }

    if (data.warehouseId !== findPrescriptionById.warehouseId) {
      updatePrescriptionContent.push(`Sửa kho: ${data.warehouseId}`);
    }

    const oldItems = findPrescriptionById.items?.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
    }));
    const newItems = items?.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
    })) ?? [];

    newItems.forEach(item => {
      const oldItem = oldItems.find(one => one.productId === item.productId);

      if (oldItem) {
        if (oldItem.quantity !== item.quantity) {
          const delta =
            item.quantity - oldItem.quantity > 0
              ? `+ ${item.quantity - oldItem.quantity}`
              : `- ${oldItem.quantity - item.quantity}`;

          updatePrescriptionContent.push(`${delta} ${item.productName}`);
        }
      } else {
        updatePrescriptionContent.push(`+ ${item.quantity} ${item.productName}`);
      }
    });

    oldItems.forEach((item) => {
      if (!newItems.find((one) => one.productId === item.productId)) {
        updatePrescriptionContent.push(`- ${item.quantity} ${item.productName}`);
      }
    });

    /** ------------------ Build listItems (SAFE MERGE) ------------------ **/
    const newItemMap = new Map(items.map(i => [i.productId, i]));

    let listItems: Prisma.ClinicServicePrescriptionItemUncheckedCreateWithoutPrescriptionInput[]
      = findPrescriptionById.items.map(({ id, createdAt, updatedAt, prescriptionId, ...oldItem }) => {
        const updatedItem = newItemMap.get(oldItem.productId);

        if (!updatedItem) {
          // Item cũ không còn trong FE nhưng vẫn giữ nếu là additionalItem
          if (oldItem.isAdditionalItemFromOrder) {
            return {
              ...oldItem,
              actualPurchaseQuantity: Number(oldItem.actualPurchaseQuantity ?? 0),
              components: Array.isArray(oldItem.components)
                ? (oldItem.components as unknown as Prisma.InputJsonObject)
                : [],
            };
          }
          return null; // item thường — không giữ lại
        }

        // Merge components an toàn
        const safeComponents =
          updatedItem.components !== undefined
            ? updatedItem.components // FE gửi thì dùng FE
            : oldItem.components; // FE không gửi thì giữ cũ

        return {
          ...oldItem,
          ...updatedItem,
          components: Array.isArray(safeComponents)
            ? (safeComponents as unknown as Prisma.InputJsonObject)
            : [],
          actualPurchaseQuantity: Number(oldItem.actualPurchaseQuantity ?? 0),
        };
      });

    // Loại bỏ null do các item thường bị bỏ
    listItems = listItems.filter(Boolean);

    // Thêm item mới hoàn toàn
    items.forEach((i) => {
      if (!findPrescriptionById.items.some(old => old.productId === i.productId)) {
        listItems.push({
          ...i,
          platformId: user.platformId,
          components: Array.isArray(i.components)
            ? (i.components as unknown as Prisma.InputJsonObject)
            : [],
          actualPurchaseQuantity: 0,
        });
      }
    });

    /** ------------------ Transaction ------------------ **/
    const result = await this.txHost.withTransaction(async () => {
      const updatePrescription = await this.prescriptionsRepository.updatePrescription(
        user.platformId,
        findPrescriptionById.id,
        prescriptionData,
      );

      await this.prescriptionsRepository.updatePrescriptionItems(
        user.platformId,
        findPrescriptionById.id,
        listItems,
      );

      if (staffData) await this.visitRepository.updateStaff(user.platformId, visitId, staffData);

      if (updatePrescriptionContent?.length > 0) {
        await this.prescriptionsRepository.createPrescriptionHistory({
          platformId: user.platformId,
          visitId,
          action: PRESCRIPTION_ACTIONS.UPDATE.ACTION(user.name),
          actionDetail: updatePrescriptionContent.join('\n'),
        });
      }

      await this.serviceWalletService.updateServiceWalletAccordingToPrescription(
        user.platformId,
        findPrescriptionById.code,
        listItems.map((i) => ({
          ...i,
          vatRate: i.vatRate || 0,
          originalPrice: i.originalPrice || 0,
          components: Array.isArray(i.components) ? i.components : [],
        })),
      );

      return updatePrescription;
    });

    /** ------------------ Emit event ------------------ **/
    const medicines = listItems
      .filter(item => item?.uomName === UOM.PILL)
      .map(item => item.productName);

    this.pubClient.emit<string, VisitEventPayload>(redisTopics.UPSERT_VISIT, {
      action: 'UPDATE',
      data: {
        visitId,
        prescriptionItems: medicines,
      },
    });

    const updateIntegratedPrescriptionItemsRequest = new UpdateIntegratedPrescriptionItemsRequest({
      platformId: user.platformId,
      visitId,
    });

    await firstValueFrom(
      this.integrationServiceGrpcClient.updateIntegratedPrescriptionItems(updateIntegratedPrescriptionItemsRequest),
    );

    return result;
  }

  async getPrescriptionByCode(platformId: number, prescriptionCode: string) {
    return this.prescriptionsRepository.findByCode(platformId, prescriptionCode, true);
  }

  async updateActualPurchaseQuantityInPrescription(
    platformId: number,
    prescriptionCode: string,
    body: {
      productId: number;
      actualPurchaseQuantity: number;
    }[],
    operation: 'increment' | 'decrement',
  ) {
    const findPrescriptionByCode = await this.prescriptionsRepository.findByCode(platformId, prescriptionCode, true);

    if (!findPrescriptionByCode) {
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.PRESCRIPTION_NOT_FOUND);
    }

    const result = await this.prescriptionsRepository.updateActualPurchaseQuantityInPrescription(platformId, findPrescriptionByCode.id, body, operation);

    return result;
  }

  async filterPrescriptionProductByGroup(platformId: number, prescriptionId: number, group: ProductGroup) {
    const prescriptionItems = await this.prescriptionsRepository.findByPrescriptionId(platformId, prescriptionId);
    const data = [];
    for (let i = 0; i < prescriptionItems.length; i += 1) {
      const id = prescriptionItems[i].productId;
      const request = new FindOneRequest({ platformId, id });
      const response = await this.productGrpcClient.findOne(request);
      const result = new FindOneResponse(await firstValueFrom(response));
      if (result.product.group === group) { data.push(prescriptionItems[i]); }
    }
    return data;
  }

  async createPrescriptionItems(
    platformId: number,
    prescriptionId: number,
    items: CreatePrescriptionItemDto[],
  ) {
    const createData = items.map((item) => ({
      ...item,
      platformId,
      prescriptionId,
      components: Array.isArray(item.components) ? item.components as unknown as Prisma.InputJsonObject : [],
    }));
    return this.prescriptionsRepository.createPrescriptionItems(platformId, prescriptionId, createData);
  }

  async deletePrescriptionAdditionalItems(
    prescriptionId: number,
  ) {
    return this.prescriptionsRepository.deletePrescriptionAdditionalItems(prescriptionId);
  }

  async findPrescriptionByCustomerId(platformId: number, customerId: number) {
    const result = await this.prescriptionsRepository.findPrescriptionByCustomerId(platformId, customerId);

    const productIds = result.flatMap((prescription) => prescription.items.map((item) => item.productId));

    const getListProductIdsBody = new GetListProductByIdsRequest({
      platformId,
      ids: productIds,
    });

    const getListProductIds = this.productGrpcClient.getListProductByIds(getListProductIdsBody);

    const { products } = new GetListProductByIdsResponse(await firstValueFrom(getListProductIds));

    const getStaffByIdBody = new FindStaffByIdRequest({
      platformId,
      staffIds: result.map((prescription) => prescription.createdById),
    });

    const getStaffById = this.authGrpcClient.findStaffById(getStaffByIdBody);

    const { staffs } = new FindStaffByIdResponse(await firstValueFrom(getStaffById));

    const prescriptions = result.map((prescription) => ({
      ...prescription,
      createdByLegalName: staffs.find((staff) => staff.staffId === prescription.createdById)?.staffLegalName,
      items: prescription.items.map((item) => ({
        ...item,
        group: products.find((product) => product.id === item.productId)?.group,
      })),
    }));

    return prescriptions;
  }

  async findPrescriptionsByCodes(platformId: number, codes: string[]) {
    return this.prescriptionsRepository.findPrescriptionsByCodes(platformId, codes);
  }

  async removeIsAdditionalStatus(user: GetUserDto, itemId: number) {
    const prescriptionItem = await this.prescriptionsRepository.findPrescriptionItemById(user.platformId, itemId);

    if (!prescriptionItem) {
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.PRESCRIPTION_ITEM_NOT_FOUND);
    }

    if (!prescriptionItem.isAdditionalItemFromOrder) {
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.PRESCRIPTION_ITEM_NOT_ADDITIONAL);
    }

    const { prescriptionId } = prescriptionItem;

    const prescription = await this.prescriptionsRepository.findPrescriptionById(user.platformId, prescriptionId);

    const { visitId } = prescription;

    const updateCommissionRevenueConsultantByVisitId = this.reportGrpcClient.updateCommissionRevenueConsultantByVisitId({
      platformId: user.platformId,
      visitId,
    });

    await firstValueFrom(updateCommissionRevenueConsultantByVisitId);

    return this.prescriptionsRepository.removeIsAdditionalStatus(user.platformId, itemId);
  }
}
