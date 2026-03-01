import { faker } from '@faker-js/faker';
import { CategoryType, Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds, randomValidId } from './helpers';

// const NUMBER_OF_ITEMS = 10;

const prisma = new PrismaClient();

async function createBarcodes() {

  const products = await prisma.productServiceProduct.findMany({
    include: {
      unitMeasurement: true,
    },
    // skip: 0,
    // take: NUMBER_OF_ITEMS,
  });

  const listBarcodes: Prisma.WarehouseServiceBarcodeUncheckedCreateInput[] = [];

  for (let i = 0; i < products.length; i++) {
    const product = products[i];

    const numberOfBarcodes = faker.number.int({ min: 1, max: 5 })

    for (let j = 0; j < numberOfBarcodes; j++) {
      const barcode: Prisma.WarehouseServiceBarcodeUncheckedCreateInput = {
        platformId: 1,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        uomId: product.unitMeasurement.id,
        uomName: product.unitMeasurement.name,
        lotNumber: faker.string.alpha(10),
        mfgDate: faker.date.past(),
        expDate: faker.date.future(),
        barcode: faker.string.alpha(10),
        isActive: true,
      };

      try {
        const result = await prisma.warehouseServiceBarcode.create({
          data: barcode,
        });
        console.log(`Barcode created: ${result.id}`);
      } catch (e) {
        console.error(e);
      }
    }
  }

  // await prisma.warehouseServiceBarcode.createMany({
  //   data: listBarcodes,
  //   skipDuplicates: true,
  // });

  console.log(`Seeding ${listBarcodes.length} barcodes completed.`);

}

async function createBarcodesOnStocksOnWarehouses() {
  const barCodeIds = await prisma.warehouseServiceBarcode.findMany({
    select: {
      id: true,
    },
    // skip: 0,
    // take: NUMBER_OF_ITEMS,
  });

  const stockZoneIds = await getCategoryIds(
    prisma.warehouseServiceCategory,
    CategoryType.stock_zone,
  )

  const warehouseIds = await getCategoryIds(
    prisma.warehouseServiceCategory,
    CategoryType.warehouse,
  )

  const listData: Prisma.WarehouseServiceBarcodeStockUncheckedCreateInput[] = [];

  for (let i = 0; i < barCodeIds.length; i++) {
    for (let j = 0; j < stockZoneIds.length; j++) {
      for (let k = 0; k < warehouseIds.length; k++) {
        const data: Prisma.WarehouseServiceBarcodeStockUncheckedCreateInput = {
          platformId: 1,
          barcodeId: barCodeIds[i].id,
          stockZoneId: stockZoneIds[j],
          warehouseId: warehouseIds[k],
          quantity: Number(faker.finance.amount({ min: 10, max: 1000 })),
        };
        listData.push(data);
        try {
          const result = await prisma.warehouseServiceBarcodeStock.create({
            data,
          });

          console.log(`Barcode on stock on warehouse created: ${result.id}`);
        } catch (e) {
          console.error(e);
        }
      }
    }
  }


  // await prisma.warehouseServiceBarcodeStock.createMany({
  //   data: listData,
  //   skipDuplicates: true,
  // });

  console.log(`Seeding ${barCodeIds.length * stockZoneIds.length * warehouseIds.length} barcodes on stocks on warehouses completed.`);
}

async function main() {
  await createBarcodes();
  await createBarcodesOnStocksOnWarehouses();
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
