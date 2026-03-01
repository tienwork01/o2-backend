import { faker } from '@faker-js/faker';
import { Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds, randomValidId } from './helpers';

const NUMBER_PRICES = 100000;

const prisma = new PrismaClient();

async function main() {
  const productIds = (await prisma.productServiceProduct.findMany({
    select: { id: true },
    where: { isActive: true },
    skip: 0,
    take: NUMBER_PRICES
  })).map(item => item.id);

  const branchIds = await getCategoryIds(
    prisma.productServiceCategory,
    'branch'
  );

  const customerGroupIds = await getCategoryIds(
    prisma.productServiceCategory,
    'customer_group'
  );

  const vatIds = (await prisma.productServiceVat.findMany({
    select: { id: true },
    where : { isActive: true }
  })).map((item: { id: number }) => item.id);

  for (let i = 0; i < productIds.length; i++) {
    
    const originalPrice = Number(faker.commerce.price({min: 10000, max: 1000000}));
    const discount = Number(faker.commerce.price({min: 10000, max: 1000000}));

    const newData: Prisma.ProductServicePriceUncheckedCreateInput = {
      platformId: 1,
      productId: productIds[i],
      customerGroupId: randomValidId(customerGroupIds),
      branchId: randomValidId(branchIds),
      vatId: randomValidId(vatIds),
      originalPrice,
      sellingPrice: originalPrice < discount ? originalPrice : originalPrice - discount,
      start: faker.date.past(),
      end: faker.date.soon(),
      isActive: faker.datatype.boolean(),
      creatorId: 1,
      creatorName: 'Admin',
    }

    try {
      const createdPrice = await prisma.productServicePrice.create({
        data: newData,
      })
      console.log(`Seeding price ${createdPrice.id}: ${createdPrice.sellingPrice} completed.`);
      
    } catch (error) {
      console.log(error);
    }
  }

  console.log(`Seeding ${productIds.length} prices completed.`);
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
