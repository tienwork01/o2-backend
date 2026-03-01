import { faker } from '@faker-js/faker';
import { Prisma, PrismaClient, ProductServiceProductCategory } from '@prisma/client';
import { randomValidId } from './helpers';

const NUMBER_OF_CATEGORY = 50;

const prisma = new PrismaClient();

async function create(
  input: Omit<Prisma.ProductServiceProductCategoryCreateInput, 'left' | 'right'>,
): Promise<ProductServiceProductCategory> {
  const {
    name, parentId, platformId, isActive,
  } = input;

  const createdCategory = await prisma.$transaction(
    async (prismaTx) => {
      await prismaTx.$executeRaw`SELECT * FROM product_service_product_category WHERE platform_id = ${platformId} FOR UPDATE`;

      let left = 1;
      let right = 2;

      // If parentId is null, then it's a root category
      if (!parentId) {
        const maxRightCategory =
          await prismaTx.productServiceProductCategory.findFirst({
            where: {
              platformId,
            },
            orderBy: {
              right: 'desc',
            },
          });

        const maxRight = maxRightCategory?.right ?? 0;
        left = maxRight + 1;
        right = maxRight + 2;
      }

      if (parentId) {
        const parentCategory =
          await prismaTx.productServiceProductCategory.findFirstOrThrow({
            where: {
              id: parentId,
              platformId,
            },
          });

        await prismaTx.productServiceProductCategory.updateMany({
          data: { left: { increment: 2 } },
          where: {
            left: { gte: parentCategory.right },
            platformId,
          },
        });

        await prismaTx.productServiceProductCategory.updateMany({
          data: { right: { increment: 2 } },
          where: {
            right: { gte: parentCategory.right },
            platformId,
          },
        });

        left = parentCategory.right;
        right = parentCategory.right + 1;
      }

      const category = await prismaTx.productServiceProductCategory.create({
        data: {
          name,
          platformId,
          parentId,
          left,
          right,
          isActive,
        },
      });

      return category;
    },
  );

  return createdCategory;
}

async function main() {
  for(let i = 0; i < NUMBER_OF_CATEGORY; i ++) {
    const productCategoryIds = (await prisma.productServiceProductCategory.findMany({
      select: { id: true }
    })).map(item => item.id);
  
    try {
      // Determine parentId to be either null or a random value from productCategoryIds
      // There's a 10% chance for parentId to be null, enhancing variability
      const parentId = Math.random() < 0.1 ? null : 
        randomValidId(productCategoryIds);
  
      const createdProduct = await create({
        platformId: 1,
        name: faker.commerce.product(),
        isActive: faker.datatype.boolean(),
        parentId: parentId
      })

      console.log(`Seeding product category type ${i+1}: ${createdProduct.name} completed.`);
    } catch (error) {
      console.log(error);
    }
  }

  console.log('Seeding product category type completed.');
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

