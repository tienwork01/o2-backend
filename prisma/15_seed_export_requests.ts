import { faker } from '@faker-js/faker';
import { CategoryType, Prisma, PrismaClient, ExportRequestStatus } from '@prisma/client';
import { getCategoryIds, randomValidId } from './helpers';

const NUMBER_OF_REQUESTS = 20;

const prisma = new PrismaClient();

async function main() {

  const warehouseIds = await getCategoryIds(
    prisma.cateServiceCategory,
    CategoryType.warehouse
  );

  const typeIds = await getCategoryIds(
    prisma.cateServiceCategory,
    CategoryType.export_type
  );

  const creators = await prisma.authServiceUsersOnRoles.findMany({where: {roleId: 1}, select: {user : {
    select: {
      name: true,
      id: true,
    }
  }}})

  for (let i = 0; i < NUMBER_OF_REQUESTS; i++) {
    const creator = creators[faker.number.int({ min: 0, max: creators.length - 1 })];

    const newRequest: Prisma.WarehouseServiceExportRequestUncheckedCreateInput = {
      platformId: 1,
      code: faker.string.alpha(10),
      referenceCode: faker.string.alpha(10),
      warehouseId: randomValidId(warehouseIds),
      typeId: randomValidId(typeIds),
      creatorId: creator.user.id,
      creatorName: creator.user.name,
      status: ExportRequestStatus.NEW,
    }

    const createdRequest = await prisma.warehouseServiceExportRequest.create({
      data: newRequest,
    });

    const products = await prisma.productServiceProduct.findMany({
      where: {
        isActive: true,
      },
      include: {
        unitMeasurement: true,
      },
      skip: 0,
      take: NUMBER_OF_REQUESTS,
    });

    // Dynamic number of items per order based on products length
    const NUMBER_OF_ITEMS_PER_ORDER = faker.number.int({ min: 1, max: products.length });

    // Create an order entry for the order just created
    for (let j = 0; j < NUMBER_OF_ITEMS_PER_ORDER; j++) {
      const product = products[faker.number.int({ min: 0, max: products.length - 1 })];
      const quantity = faker.number.int({ min: 10, max: 200 });
     
      const newItem: Prisma.WarehouseServiceExportRequestItemUncheckedCreateInput = {
        platformId: 1,
        requestId: createdRequest.id,
        productId: product.id,
        productName: product.name,
        sku: product.sku ?? '',
        uomId: product.unitMeasurement.id,
        uomName: product.unitMeasurement.name,
        lineItemId: j + 1,
        requestedQuantity: quantity,
        exportedQuantity: faker.number.int({ min: 0, max: quantity }),
        creatorId: creator.user.id,
        creatorName: creator.user.name,
      };

      await prisma.warehouseServiceExportRequestItem.create({
        data: newItem,
      });

    

    console.log('Seeding export requests completed.');
  }
}
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
