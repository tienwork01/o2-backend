import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

type TransactionItem = {
  productId: number;
  itemLineId: number;
  requestedQuantity: number;
};

@Injectable()
export class WarehouseTransferItemRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async createMany(data: Prisma.WarehouseServiceWarehouseTransferItemCreateManyInput[]) {
    return this.txHost.tx.warehouseServiceWarehouseTransferItem.createMany({
      data,
    });
  }

  async updateMany(platformId: number, requestId: number, data: TransactionItem[]) {
    const updateOperations = data.map((item) =>
      this.txHost.tx.warehouseServiceWarehouseTransferItem.updateMany({
        where: {
          platformId,
          requestId,
          productId: item.productId,
          itemLineId: item.itemLineId,
        },
        data: {
          requestedQuantity: item.requestedQuantity,
        },
      }));

    return Promise.all(updateOperations);
  }

  async deleteMany(platformId: number, requestId: number, ids: number[]) {
    return this.txHost.tx.warehouseServiceWarehouseTransferItem.deleteMany({
      where: {
        platformId,
        requestId,
        id: { in: ids },
      },
    });
  }
}
