import { faker } from '@faker-js/faker';
import { CategoryType, ExportTransactionStatus, Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds, randomValidId } from './helpers';

const NUMBER_OF_ITEMS = 10;

const prisma = new PrismaClient();

async function createExportTransactionItems () {

  // Just seed data, don't care about the actual linking to other tables
  const transactionIds = await prisma.warehouseServiceExportTransaction.findMany({
    select: {
      id: true,
    },
    skip: 0,
    take: NUMBER_OF_ITEMS,
  });

  const barCodeIds = await prisma.warehouseServiceBarcode.findMany({
    select: {
      id: true,
    },
    skip: 0,
    take: NUMBER_OF_ITEMS,
  });

  const listExportTransactionItems: Prisma.WarehouseServiceExportTransactionItemUncheckedCreateInput[] = [];

  for (let i = 0; i < transactionIds.length; i++) {

    const exportTransaction: Prisma.WarehouseServiceExportTransactionItemUncheckedCreateInput = {
      platformId: 1,
      transactionId: transactionIds[i].id,
      itemLineId: i+1,
      barcodeId: barCodeIds[i].id,
      quantity: faker.number.int({ min: 1, max: 10 }),
      isActive: true,
      createdAt: faker.date.past(),
      updatedAt: faker.date.recent(),
    };

    listExportTransactionItems.push(exportTransaction);

  }

  await prisma.warehouseServiceExportTransactionItem.createMany({
    data: listExportTransactionItems,
    skipDuplicates: true,
  });
  
  
  console.log(`Seeding ${NUMBER_OF_ITEMS} export transaction items completed.`);

}


async function main() {
  await createExportTransactionItems();
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
