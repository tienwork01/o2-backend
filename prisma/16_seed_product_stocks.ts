import { faker } from '@faker-js/faker';
import { CategoryType, Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds} from './helpers';

// const NUMBER_OF_PRODUCTS = 20;

const prisma = new PrismaClient();

async function main() {

  const warehouseIds = await getCategoryIds(
    prisma.warehouseServiceCategory,
    CategoryType.warehouse
  );

  const stockZoneId = await getCategoryIds(
    prisma.warehouseServiceCategory,
    CategoryType.stock_zone
  );

  const products = await prisma.productServiceProduct.findMany({
    where: {
      isActive: true,
    },
    include: {
      unitMeasurement: true,
    },
    // skip: 0,
    // take: NUMBER_OF_PRODUCTS,
  });

  const listProductStocks: Prisma.WarehouseServiceProductStockUncheckedCreateInput[] = [];

  products.forEach(product => {
    const availableQuantity = faker.number.int({ min: 200, max: 2000 });
    warehouseIds.forEach(async warehouseId => {

        const newItem: Prisma.WarehouseServiceProductStockUncheckedCreateInput = {
          platformId: 1,
          productId: product.id,
          productName: product.name,
          sku: product.sku ?? '',
          uomId: product.unitMeasurement.id,
          uomName: product.unitMeasurement.name,
          warehouseId,
          availableQuantity: availableQuantity,
          physicalQuantity: availableQuantity + 100,
          createdAt: faker.date.recent(),
          updatedAt: faker.date.recent(),
        };

        listProductStocks.push(newItem);

    });
  });

  await prisma.warehouseServiceProductStock.createMany({
    data: listProductStocks,
    skipDuplicates: true,
  });
  console.log(`Seeding ${listProductStocks.length} products stock completed.`);
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
