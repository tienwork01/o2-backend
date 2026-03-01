import { faker } from '@faker-js/faker';
import { Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds, randomValidId } from './helpers';

const NUMBER_OF_COMMISSIONS = 10;

const prisma = new PrismaClient();

async function main() {
  const titleIds = await getCategoryIds(
    prisma.productServiceCategory,
    'title'
  );

  const productIds = (await prisma.productServiceProductType.findMany({
    select: { id: true },
  })).map(item => item.id);

  const typeIds = (await prisma.productServiceCommissionType.findMany({
    select: { id: true },
  })).map(item => item.id);

  for (let i = 0; i < productIds.length; i++) {
    const newCommission: Prisma.ProductServiceCommissionUncheckedCreateInput = {
      platformId: 1,
      productId: randomValidId(productIds),
      titleId: randomValidId(titleIds),
      commissionRate: faker.number.float({ max: 10, min: 0 }),
      commissionCash: faker.number.int({ max: 100000, min: 1000 }),
      start: "2024-02-07T08:30:00.218Z",
      end: "2024-03-31T08:30:00.218Z",
      isActive: faker.datatype.boolean(),
      typeId: randomValidId(typeIds),
      creatorId: 1,
      creatorName: 'Admin',
    }

    console.log(`Seeding commission ${i+1}: ${newCommission.commissionRate} completed.`);

    try {
      await prisma.productServiceCommission.create({
        data: newCommission
      })
    } catch (error) {
      console.log(error);
    }
  }

  console.log(`Seeding ${productIds.length} commissions completed.`);
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
