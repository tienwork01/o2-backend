import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { updateMultiLineQuantity } from '@n-utils';

type UpdateQuantityValues =
  [platform_id: number, request_id: number, product_id: number, line_item_id: number, imported_quantity: number];

@Injectable()
export class ExportRequestItemRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findByRequestId(requestId: number, platformId: number, include?: Prisma.WarehouseServiceExportRequestItemInclude) {
    return this.prismaService.warehouseServiceExportRequestItem.findMany({
      where: {
        platformId,
        requestId,
      },
      include,
    });
  }

  async updateExportedQuantities(values: UpdateQuantityValues[], operation: 'increment' | 'decrement') {
    await updateMultiLineQuantity<UpdateQuantityValues>(
      this.txHost.tx,
      'warehouse_service_export_request_items',
      'exported_quantity',
      ['platform_id', 'request_id', 'product_id', 'line_item_id'],
      operation === 'increment' ? '+' : '-',
      values,
    );
  }
}
