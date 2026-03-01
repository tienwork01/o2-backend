import { faker } from '@faker-js/faker';
import { CategoryType, Prisma, PrismaClient, PromotionType, PromotionStatus } from '@prisma/client';

const prisma = new PrismaClient();

const platformId = 1;

const NUMBER_OF_PROMOTIONS = 20;

async function seedPromotionByProductQuantity() {

  const branches = await prisma.productServiceCategory.findMany({
    where: {
      categoryType: CategoryType.branch,
    },
  });

  const products = await prisma.productServiceProduct.findMany({
    where: {
      platformId,
      // name: {
      //   contains: 'test',
      //   mode: 'insensitive',
      // },
    },
    take: 1000,
  });

  const customers = await prisma.customerServiceCustomer.findMany({
    where: {
      platformId,
      // name: {
      //   contains: 'test',
      //   mode: 'insensitive',
      // },
    },
    take: 1000,

  });

  const customerTiers = await prisma.customerServiceTier.findMany({
    where: {
      platformId,
    }
  });

  const customerGroups = await prisma.productServiceCategory.findMany({
    where: {
      platformId,
    }
  });

  const randomizedCustomerConditions = () => {
    const type = faker.number.int({ min: 1, max: 4 })
    switch (type) {
      case 1:
        return {
          customerIdConditions: {
            createMany: {
              data: faker.helpers.arrayElements(customers, faker.number.int({ min: 1, max: customers.length })).map(customer => ({
                platformId,
                customerId: customer.id,
                customerName: customer.name,
                customerPhone: customer.phone,
              })),
            },
          },
        }

      case 2:
        return {
          customerGroupConditions: {
            createMany: {
              data: faker.helpers.arrayElements(customerGroups, faker.number.int({ min: 1, max: customerGroups.length })).map(customerGroup => ({
                platformId,
                customerGroupId: customerGroup.id,
              })),
            },
          },
        }

      case 3:
        return {
          customerTierConditions: {
            createMany: {
              data: faker.helpers.arrayElements(customerTiers, faker.number.int({ min: 1, max: customerTiers.length })).map(customerTier => ({
                platformId,
                customerTierId: customerTier.id,
                customerTierName: customerTier.name,
              })),
            },
          },
        }

      case 4:
        return {}

      default:
        return {}
    }
  }

  const promotionsData: Prisma.PromotionServicePromotionUncheckedCreateInput[] = Array.from({ length: NUMBER_OF_PROMOTIONS }, (_, _index) => {

    const code = faker.string.alphanumeric(6);

    const budget = faker.number.int({ min: 1000000, max: 10000000 });

    const spentAmount = faker.number.int({ min: 100000, max: budget });

    const promotionStatus = faker.helpers.arrayElement([PromotionStatus.DRAFT, PromotionStatus.ACTIVE, PromotionStatus.DONE, PromotionStatus.CANCELED]) as PromotionStatus;

    const currentDate = new Date();

    const endDate = (() => {
      return promotionStatus === PromotionStatus.DONE ? faker.date.recent() : faker.date.future();
    })();

    const startDate = (() => {
      if (promotionStatus === PromotionStatus.DRAFT) return faker.date.between({from: currentDate, to: endDate});
      if (promotionStatus === PromotionStatus.ACTIVE) return faker.date.recent({refDate: currentDate < endDate ? currentDate : endDate});
      return faker.date.recent({refDate: endDate});
    })();

    const branchConditions = faker.helpers.arrayElements(branches, faker.number.int({ min: 1, max: branches.length })).map(branch => ({
      platformId,
      branchId: branch.id,
    }))

    const vouchers = faker.helpers.arrayElements(products, faker.number.int({ min: 1, max: 10 })).flatMap(product => [{
      platformId,
      code: faker.string.alphanumeric(6),
      productId: product.id,  
      productName: product.name,
      sku: product.sku ?? '',
      minQuantity: faker.number.int({ min: 1, max: 5 }),
      maxQuantity: faker.number.int({ min: 6, max: 10 }),
      discountAmount: faker.number.int({ min: 10000, max: 20000 }),
      discountRate: faker.number.float({ min: 0.1, max: 0.5, precision: 0.01 }),
    },
    {
      platformId,
      code: faker.string.alphanumeric(6),
      productId: product.id,  
      productName: product.name,
      sku: product.sku ?? '',
      minQuantity: faker.number.int({ min: 11, max: 15 }),
      maxQuantity: faker.number.int({ min: 16, max: 20 }),
      discountAmount: faker.number.int({ min: 20000, max: 30000 }),
      discountRate: faker.number.float({ min: 0.5, max: 1, precision: 0.01 }),
      }
    ])

    return {
      platformId,
      code,
      name: `Promotion ${code}`,
      description: `Description of Promotion ${code}`,
      promotionType: PromotionType.PRODUCT_QUANTITY,
      promotionStatus,
      startDate,
      endDate,
      budget,
      spentAmount,
      branchConditions: {
        createMany: {
          data: branchConditions
        }
      },
      ...randomizedCustomerConditions(),
      vouchers: {
        createMany: {
          data: vouchers
        } 
      }
    };
  });

  await Promise.all(promotionsData.map(async promotion => {
    await prisma.promotionServicePromotion.create({
      data: promotion,
    });
  }));
  console.log(`Seeding ${promotionsData.length} promotions completed.`);
}

async function main() {
  await seedPromotionByProductQuantity()
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
