import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

type TransactionItem = {
  barcodeId: number;
  itemLineId: number;
  quantity: number;
};

@Injectable()
export class ExportTransactionItemRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async createMany(data: Prisma.WarehouseServiceExportTransactionItemCreateManyInput[]) {
    return this.txHost.tx.warehouseServiceExportTransactionItem.createMany({
      data,
    });
  }

  async updateMany(platformId: number, transactionId: number, data: TransactionItem[]) {
    const updateOperations = data.map((item) =>
      this.txHost.tx.warehouseServiceExportTransactionItem.updateMany({
        where: {
          platformId,
          transactionId,
          barcodeId: item.barcodeId,
          itemLineId: item.itemLineId,
        },
        data: {
          quantity: item.quantity,
        },
      }));

    return Promise.all(updateOperations);
  }

  async deleteMany(platformId: number, transactionId: number, ids: number[]) {
    return this.txHost.tx.warehouseServiceImportTransactionItem.deleteMany({
      where: {
        platformId,
        transactionId,
        id: { in: ids },
      },
    });
  }

  async findByTransactionId(platformId: number, transactionId: number) {
    return this.txHost.tx.warehouseServiceImportTransactionItem.findMany({
      where: {
        platformId,
        transactionId,
        isActive: true,
      },
    });
  }
}
