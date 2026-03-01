import { faker } from '@faker-js/faker';
import { CategoryType, ExportTransactionStatus, Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds, randomValidId } from './helpers';

const NUMBER_OF_ITEMS = 10;

const prisma = new PrismaClient();

async function createExportTransactions () {
 
  // Just seed data, don't care about the actual linking to other tables
  const requestIds = await prisma.warehouseServiceExportRequest.findMany({
    select: {
      id: true,
    },
    skip: 0,
    take: NUMBER_OF_ITEMS,
  });

  const stockZoneIds = await getCategoryIds(
    prisma.warehouseServiceCategory,
    CategoryType.stock_zone,
  );

  const listExportTransactions: Prisma.WarehouseServiceExportTransactionUncheckedCreateInput[] = [];

  for (let i = 0; i < requestIds.length; i++) {
    const requestId = requestIds[i];

    const exportTransaction: Prisma.WarehouseServiceExportTransactionUncheckedCreateInput = {
      platformId: 1,
      code: faker.string.alpha(10),
      requestId: requestId.id,
      stockZoneId: randomValidId(stockZoneIds),
      note: faker.lorem.lines(1),
      status: ExportTransactionStatus.DONE,
      creatorId: 1,
      creatorName: 'Admin',
      isActive: true,
      createdAt: faker.date.past(),
      updatedAt: faker.date.recent(),
    };

    listExportTransactions.push(exportTransaction);

  }

  await prisma.warehouseServiceExportTransaction.createMany({
    data: listExportTransactions,
    skipDuplicates: true,
  });
  
  console.log(`Seeding ${NUMBER_OF_ITEMS} export transactions completed.`);

}


async function main() {
  await createExportTransactions();
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
