import { faker } from '@faker-js/faker';
import { Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds, randomValidId } from './helpers';

const NUMBER_OF_PRODUCTS = 100000;

const prisma = new PrismaClient();

async function main() {
  const uomIds = await getCategoryIds(
    prisma.productServiceCategory, 
    'unit_of_measurement'
  );

  const productTypeIds = (await prisma.productServiceProductType.findMany({
    select: { id: true },
  })).map(item => item.id);

  const productCategoryIds = (await prisma.productServiceProductCategory.findMany({
    select: { id: true }
  })).map(item => item.id);

  for (let i = 0; i < NUMBER_OF_PRODUCTS; i++) {
    const newProduct: Prisma.ProductServiceProductUncheckedCreateInput = {
      platformId: 1,
      imageUrl: faker.image.avatarLegacy(),
      sku: faker.commerce.isbn(13),
      barcode: faker.string.alpha(10),
      name: faker.commerce.productName(),
      accountingName: faker.commerce.product(),
      technicalName: faker.commerce.product(),
      mobileName:faker.commerce.product(),
      description: faker.commerce.productDescription(),
      uomId: randomValidId(uomIds),
      productTypeId: randomValidId(productTypeIds),
      categoryId: randomValidId(productCategoryIds),
      referenceCode: faker.string.alpha(10),
      originCountry: faker.location.country(),
      averageCompletionTime: faker.number.int({ max: 100 }),
      volume: String(faker.number.int({ max: 100 })),
      weight: String(faker.number.int({ max: 100 })),
      shippingWeight: String(faker.number.int({ max: 100 })),
      packagingSpecification: faker.lorem.sentence(),
      utility: faker.lorem.sentence(),
      // estimatedUsageTime: faker.date.future().toDateString(),
      usageFrequency: faker.lorem.word(),
      instruction: faker.lorem.sentence(),
      usage:faker.lorem.sentence(),
      indication: faker.lorem.sentence(),
      unwantedEffectAndCountermeasure: faker.lorem.sentence(),
      ingredient: faker.commerce.productMaterial(),
      note: faker.lorem.sentence(),
      isVip:faker.datatype.boolean(),
      isActive: faker.datatype.boolean()
    }

    try {
      const createdProduct = await prisma.productServiceProduct.create({
        data: newProduct
      })
      console.log(`Product ${i} created: ${createdProduct.name}`);
      
    } catch (error) {
      console.log(error);
    }
  }

  console.log('Seeding Products completed.');
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
