import {
  GetListProductByIdsRequest, GetListProductByIdsResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { COMMON_CONSTANT, SortOrder } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { CategoryType } from '@prisma/client';
import { FilterProductUsageDto } from './dto/filter-product-usage.dto';
import { ProductUsageRepository } from './product-usage.repository';
import { CategoryRepository } from '../categories/categories.repository';

@Injectable()
export class ProductUsageService {
  private productGrpcClient;

  constructor(
    private readonly productUsageRepository: ProductUsageRepository,
    private readonly categoryRepository: CategoryRepository,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
  }

  async findAll(platformId: number, customerId: number, filter: FilterProductUsageDto, status: 'used' | 'using') {
    // find all products in orders
    const products: Array<{
      buyCount?: number;
      id?: number;
      platformId?: number;
      isActive?: boolean;
      createdAt?: Date;
      updatedAt?: Date;
      orderId?: number;
      itemLineId?: number;
      productId?: number;
      productName?: string;
      productTypeId?: number;
      paymentDate?: Date;
      estimatedUsageTime?: number;
      routineId?: number;
      sellingPrice?: number;
      lastPaymentDate?: Date;
      routineName?: string;
      routine?: any;
    }> = await this.productUsageRepository.findAllProducts(platformId, customerId);

    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE, routineIds } = filter;
    // get list product by product ids
    const getListProductIdsBody = new GetListProductByIdsRequest({
      platformId,
      ids: products.map((product) => product.productId),
    });

    const getListProductIds = this.productGrpcClient.getListProductByIds(getListProductIdsBody);

    const getListProductByIdsResponse = new GetListProductByIdsResponse(await firstValueFrom(getListProductIds));

    const listProductHavingEstimateUsageTime = getListProductByIdsResponse.products.filter((product) => product.estimatedUsageTime !== null && product.estimatedUsageTime !== 0);
    const listProductHavingEstimateUsageTimeIds = listProductHavingEstimateUsageTime.map((product) => product.id);

    const buyCountMap = new Map();

    const estimatedUsageTimeMap = new Map();
    const productRoutineMap = new Map();
    const lastPaymentDateMap = new Map();

    listProductHavingEstimateUsageTime.forEach((product) => {
      estimatedUsageTimeMap.set(product.id, product.estimatedUsageTime);
      productRoutineMap.set(product.id, product.routineId);
    });

    // filter product having estimated usage time from all products
    let resultProduct = products.filter((product) =>
      listProductHavingEstimateUsageTimeIds.includes(product.productId) &&
      (!routineIds || routineIds.includes(productRoutineMap.get(product.productId))));

    resultProduct.forEach((product) => {
      buyCountMap.set(product.productId, buyCountMap.get(product.productId) ? buyCountMap.get(product.productId) + 1 : 1);

      const existingPaymentDate = lastPaymentDateMap.get(product.productId);

      const lastPaymentDate = existingPaymentDate === undefined || existingPaymentDate < product.paymentDate
        ? product.paymentDate
        : existingPaymentDate;

      lastPaymentDateMap.set(product.productId, lastPaymentDate);
    });

    const allRoutines = await this.categoryRepository.getCategories(
      platformId,
      CategoryType.routine,
    );

    const existRoutineSet = new Set();
    let missingRoutine = [];
    // Find default routine "Chưa thiết lập" for products without routine
    const defaultRoutine = allRoutines.find((r) => r.name === 'Chưa thiết lập');

    resultProduct = await Promise.all(resultProduct.map(async (product) => {
      const routineId = productRoutineMap.get(product.productId);
      let routine = allRoutines.find((r) => r.id === routineId);

      // If routine not found, use default routine "Chưa thiết lập"
      if (!routine && defaultRoutine) {
        routine = defaultRoutine;
      }

      return {
        ...product,
        estimatedUsageTime: estimatedUsageTimeMap.get(product.productId),
        buyCount: buyCountMap.get(product.productId),
        routineId: routine ? routine.id : routineId,
        lastPaymentDate: lastPaymentDateMap.get(product.productId),
        routine: routine || undefined,
        routineName: routine ? routine.name : undefined,
      };
    }));

    if (status === 'using') {
      const today = new Date();
      resultProduct = resultProduct.filter((product) => {
        const paymentDate = new Date(product.paymentDate);

        const { estimatedUsageTime } = product;

        const estimatedUsageTimeDate = new Date(paymentDate.setDate(paymentDate.getDate() + estimatedUsageTime));

        return today < estimatedUsageTimeDate || product.estimatedUsageTime === 0;
      });

      resultProduct = resultProduct.filter((product) => {
        existRoutineSet.add(productRoutineMap.get(product.productId));
        return true;
      });

      missingRoutine = allRoutines.filter((routine) => !existRoutineSet.has(routine.id));

      resultProduct = [...resultProduct, ...missingRoutine.map((routine) => ({
        routineId: routine.id,
        routineName: routine.name,
        paymentDate: null,
        estimatedUsageTime: 0,
        lastPaymentDate: null,
        orderId: null,
        itemLineId: null,
        productId: null,
        productName: null,
        productTypeId: null,
        routine,
      }))];
    }

    if (status === 'used') {
      const today = new Date();
      resultProduct = resultProduct.filter((product) => {
        const paymentDate = new Date(product.paymentDate);

        const { estimatedUsageTime } = product;

        const estimatedUsageTimeDate = new Date(paymentDate.setDate(paymentDate.getDate() + estimatedUsageTime));

        return today >= estimatedUsageTimeDate && product.lastPaymentDate !== null;
      });

      if (filter.sortBy === 'lastPaymentDate') {
        resultProduct = resultProduct.sort((a, b) => {
          const paymentDateA = new Date(a.paymentDate);
          const paymentDateB = new Date(b.paymentDate);

          return filter.sortDirection === SortOrder.ASC ? paymentDateA.getTime() - paymentDateB.getTime() : paymentDateB.getTime() - paymentDateA.getTime();
        });
      }
    }

    if (filter.sortBy === 'buyCount') {
      resultProduct = resultProduct.sort((a, b) => {
        if (a.buyCount && b.buyCount) {
          return filter.sortDirection === SortOrder.ASC ? a.buyCount - b.buyCount : b.buyCount - a.buyCount;
        }

        return 0;
      });
    }

    if (filter.sortBy === 'productName') {
      resultProduct = resultProduct.sort((a, b) => {
        if (a.productName && b.productName) {
          return filter.sortDirection === SortOrder.ASC ? a.productName.localeCompare(b.productName) : b.productName.localeCompare(a.productName);
        }

        return 0;
      });
    }

    if (filter.sortBy === 'sellingPrice') {
      resultProduct = resultProduct.sort((a, b) => {
        if (a.sellingPrice && b.sellingPrice) {
          return filter.sortDirection === SortOrder.ASC ? a.sellingPrice - b.sellingPrice : b.sellingPrice - a.sellingPrice;
        }

        return 0;
      });
    }

    if (filter.sortBy === 'routine') {
      resultProduct = resultProduct.sort((a, b) => {
        const routineA = a.routineName;
        const routineB = b.routineName;

        return filter.sortDirection === SortOrder.ASC ? routineA.localeCompare(routineB) : routineB.localeCompare(routineA);
      });
    }

    if (filter.sortBy === 'usedDays') {
      resultProduct = resultProduct.sort((a, b) => {
        const today = new Date();
        const paymentDateA = new Date(a.paymentDate);
        const paymentDateB = new Date(b.paymentDate);

        if (!a.paymentDate || !b.paymentDate) {
          return 0;
        }

        const usedDaysA = Math.floor((today.getTime() - paymentDateA.getTime()) / (1000 * 3600 * 24));
        const usedDaysB = Math.floor((today.getTime() - paymentDateB.getTime()) / (1000 * 3600 * 24));

        return filter.sortDirection === SortOrder.ASC ? usedDaysA - usedDaysB : usedDaysB - usedDaysA;
      });
    }

    if (!filter.sortBy) {
      if (status === 'using') {
        resultProduct = resultProduct.sort((a, b) => a.routineId - b.routineId);
      } else {
        resultProduct = resultProduct.sort((a, b) => {
          const paymentDateA = new Date(a.paymentDate);
          const paymentDateB = new Date(b.paymentDate);
          return paymentDateB.getTime() - paymentDateA.getTime();
        });
      }
    }
    // return pagination response with result product slice by page and pageSize
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedResultProduct = resultProduct.slice(startIndex, endIndex);

    return {
      ...makePaginationResponse(paginatedResultProduct, page, pageSize, resultProduct.length),
      redundantTotalCount: missingRoutine.length,
    };
  }
}
