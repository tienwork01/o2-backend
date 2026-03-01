import { faker } from '@faker-js/faker';
import { Prisma, PrismaClient } from '@prisma/client';
import { randomValidId } from './helpers';

const NUMBER_LOYALTIES = 10000;

const prisma = new PrismaClient();

async function syncProductTier() {
  const tiers = (await prisma.customerServiceTier.findMany({
    where: {
      OR: [
        { isActive: true },
        { isActive: false },
      ],
    }
  }));

  await prisma.productServiceTier.createMany({
      data: tiers,
  });

}

async function main() {

  const productIds = (await prisma.productServiceProduct.findMany({
    select: { id: true },
    where: { isActive: true },
    skip: 0,
    take: NUMBER_LOYALTIES
  })).map(item => item.id);

  await syncProductTier();

  const tierIds = (await prisma.productServiceTier.findMany({
    select: { id: true },
    where : { isActive: true }
  })).map(item => item.id);


  for (let i = 0; i < productIds.length; i++) {

    const newData: Prisma.ProductServiceLoyaltyPointUncheckedCreateInput = {
      platformId: 1,
      productId: productIds[i],
      tierId: randomValidId(tierIds),
      earningRate: faker.number.int({min: 1, max: 10}),
      start: faker.date.past(),
      end: faker.date.soon(),
      isActive: faker.datatype.boolean(),
      creatorId: 1,
      creatorName: 'Admin',
    }

    try {
      const createdLoyalty = await prisma.productServiceLoyaltyPoint.create({
        data: newData
      })
      console.log(`Seeding loyalty ${createdLoyalty.id}: ${createdLoyalty.earningRate} completed.`);
      
    } catch (error) {
      console.log(error);
    }
  }

  console.log('Seeding loyalties completed.');
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
