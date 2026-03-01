import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { updateMultiLineQuantity } from '@n-utils';
import { PrismaService } from '@n-database/prisma/prisma.service';

type UpdateQuantityValues =
  [platform_id: number, request_id: number, product_id: number, line_item_id: number, imported_quantity: number];

@Injectable()
export class ImportRequestItemRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findByRequestId(requestId: number, platformId: number, include?: Prisma.WarehouseServiceImportRequestItemInclude) {
    return this.prismaService.warehouseServiceImportRequestItem.findMany({
      where: {
        platformId,
        requestId,
      },
      include,
    });
  }

  // async updateImportedQuantity(platformId: number, data: {
  //   requestId: number,
  //   lineItemId: number,
  //   quantity: number,
  // }, operation: 'increment' | 'decrement') {
  //   const {
  //     requestId, lineItemId, quantity,
  //   } = data;
  //   await this.txHost.tx.warehouseServiceImportRequestItem.update({
  //     where: {
  //       platformId_requestId_lineItemId: {
  //         platformId,
  //         requestId,
  //         lineItemId,
  //       },
  //     },
  //     data: {
  //       importedQuantity: {
  //         [operation]: quantity,
  //       },
  //     },
  //   });
  // }

  async updateImportedQuantities(values: UpdateQuantityValues[], operation: 'increment' | 'decrement') {
    await updateMultiLineQuantity<UpdateQuantityValues>(
      this.txHost.tx,
      'warehouse_service_import_request_items',
      'imported_quantity',
      ['platform_id', 'request_id', 'product_id', 'line_item_id'],
      operation === 'increment' ? '+' : '-',
      values,
    );
  }

  async countByRequestId(requestId: number, platformId: number) {
    return this.prismaService.warehouseServiceImportRequestItem.count({
      where: {
        platformId,
        requestId,
      },
    });
  }
}
