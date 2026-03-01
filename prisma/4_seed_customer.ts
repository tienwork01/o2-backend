import { faker } from '@faker-js/faker';
import { Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds } from './helpers';

const NUMBER_OF_CUSTOMERS = 100000;

const prisma = new PrismaClient();

function randomValidId(ids: number[]) {
  return ids[faker.number.int({ min: 0, max: ids.length - 1 })]
}

async function main() {
  const customerGroupIds = await getCategoryIds(prisma.customerServiceCategory, 'customer_group');
  const tierIds = (await prisma.customerServiceTier.findMany({
    select: { id: true },
  })).map(item => item.id);

  for (let i = 0; i < NUMBER_OF_CUSTOMERS; i ++) {
    const newCustomer: Prisma.CustomerServiceCustomerUncheckedCreateInput = {
      platformId: 1,
      name: faker.person.fullName(),
      phone: faker.helpers.replaceSymbols('0#########'),
      avatarUrl: faker.image.avatarGitHub(),
      identificationNumber: faker.helpers.replaceSymbols('0#########'),
      email: faker.internet.email(),
      groupId: randomValidId(customerGroupIds),
      tierId: randomValidId(tierIds),
      sex: faker.person.sex(),
      birth: faker.date.birthdate(),
      accumulatedPoint: faker.number.int({ max: 10000 }),
      loyaltyPoint: faker.number.int({ max: 10000 }),
    }
    try {
      await prisma.customerServiceCustomer.create({
        data: newCustomer,
      });
    } catch (err) {
      console.log(err);
    }
  }
  console.log(`Seeding ${NUMBER_OF_CUSTOMERS} Customers completed.`);
}
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
