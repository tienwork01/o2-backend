import { faker } from '@faker-js/faker';
import { CategoryType, OrderStatus, OrderType, Prisma, PrismaClient } from '@prisma/client';
import { getCategoryIds, randomValidId } from './helpers';
import moment from 'moment';

const NUMBER_OF_ORDERS = 10;

const prisma = new PrismaClient();

async function main() {
  const branchIds = await getCategoryIds(
    prisma.productServiceCategory,
    CategoryType.branch
  );

  const warehouseIds = await getCategoryIds(
    prisma.productServiceCategory,
    CategoryType.warehouse
  );

  const customers = (await prisma.customerServiceCustomer.findMany({
    select: { id: true, name: true, phone: true, email: true, groupId: true },
    skip: 0,
    take: NUMBER_OF_ORDERS,
  }));


  for (let i = 0; i < NUMBER_OF_ORDERS; i++) {
    try {
      const orderType = OrderType.SOR;
      const customer = customers[faker.number.int({ min: 0, max: customers.length - 1 })];

      const findOrder = await prisma.orderServiceOrder.findFirst({
        where: {
          customerId: customer.id,
          orderType: OrderType.SOR,
        },
      });

      const newOrder: Prisma.OrderServiceOrderUncheckedCreateInput = {
        platformId: 1,
        orderType,
        code: orderType + moment().format('YYMMDDHHmmssSSS'),
        referenceCode: findOrder?.code,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        customerGroupId: customer.groupId,
        branchId: randomValidId(branchIds),
        warehouseId: randomValidId(warehouseIds),
        province: faker.location.city(),
        district: faker.location.secondaryAddress(),
        ward: faker.location.streetAddress(),
        address: faker.location.buildingNumber(),
        companyName: faker.company.name(),
        taxCode: faker.location.zipCode(),
        companyAddress: faker.location.streetAddress(),
        companyEmail: faker.internet.email(),
        status: OrderStatus.NEW,
        cashierId: 1,
        cashierName: 'Admin',
        creatorId: 1,
        creatorName: 'Admin',
      }

      const createdOrder = await prisma.orderServiceOrder.create({
        data: newOrder,
      });

      const products = await prisma.productServiceProduct.findMany({
        where: {
          isActive: true,
        },
        include: {
          unitMeasurement: true,
        }
      });

      // Dynamic number of items per order based on products length
      const NUMBER_OF_ITEMS_PER_ORDER = faker.number.int({ min: 1, max: products.length });

      // Create an order entry for the order just created
      let totalOrderPrice = 0;
      for (let j = 0; j < NUMBER_OF_ITEMS_PER_ORDER; j++) {
        const product = products[faker.number.int({ min: 0, max: products.length - 1 })];
        const quantity = faker.number.int({ min: 1, max: 5 });
        const discountRate = faker.number.float({ min: 0, max: 0.5, multipleOf: 0.01 });
        const discountAmount = faker.number.int({ min: 1, max: 10 }) * 1000;
        const sellingPrice = faker.number.int({ min: 10, max: 50 }) * 10000;
        const finalPrice = (sellingPrice - (discountRate * sellingPrice + discountAmount)) * quantity;
        totalOrderPrice += finalPrice;
        const newItem: Prisma.OrderServiceItemUncheckedCreateInput = {
          platformId: 1,
          orderId: createdOrder.id,
          itemLineId: j + 1,
          productId: product.id,
          productName: product.name,
          sku: product.sku ?? '',
          uomId: product.unitMeasurement.id,
          priceId: faker.number.int({ min: 1, max: 10 }),
          originalPrice: sellingPrice,
          sellingPrice: sellingPrice,
          discountRate,
          discountAmount,
          quantity,
          returnedQuantity: 0,
          isActive: true,
        };

        await prisma.orderServiceItem.create({
          data: newItem,
        });

        await prisma.orderServiceOrder.update({
          data: {
            totalAmount: totalOrderPrice,
          },
          where: {
            id: createdOrder.id,
          },
        });
      }

      console.log('Seeding 1 return orders completed.');
    } catch (error) {
      console.log(error);
    }
  }
  console.log('Seeding return orders completed.');
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
