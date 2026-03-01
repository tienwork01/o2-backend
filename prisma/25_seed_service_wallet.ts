
import { faker } from '@faker-js/faker';
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function CreateServiceWallet() {
    const customers = await prisma.customerServiceCustomer.findMany({});

    const serviceType = await prisma.productServiceProductType.findFirst({where: {
        name: 'Dịch vụ'
    }})

    const comboServiceType = await prisma.productServiceProductType.findFirst({where: {
        name: 'Combo dịch vụ'
    }})


    const combos = await prisma.productServiceCombo.findMany({
        where: {
            OR: [
                {
                    product: {productTypeId: comboServiceType?.id}
                },
                {
                    item: {productTypeId: serviceType?.id}
                },
            ]
        },
        include: {product: true, item: true}})

    const listService: Prisma.ClinicServiceServiceWalletUncheckedCreateInput[] = [];

    for (const customer of customers) {
        const data: Prisma.ClinicServiceServiceWalletUncheckedCreateInput[] = combos.map((combo)=>{
            const randomNumber = faker.number.int({ min: 0, max: 1 })

            return {
            orderId: 1,
            platformId: 1,
            customerId: customer.id,
            customerName: customer.name,
            customerPhone: customer.phone,
            productId: combo.item.id,
            productName: combo.item.name,
            comboId: randomNumber ? combo.product.id : null,
            comboName: randomNumber ? combo.product.name : null,
            availableQuantity: faker.number.int({ min: 1, max: 5 })
        }})

        listService.push(...data)
    }

    await prisma.clinicServiceServiceWallet.createMany({
        data: listService
    })

    console.log('Finish seeding service wallet')
}

async function main() {
   await CreateServiceWallet()
  }
  
  main()
    .catch((e) => {
      throw e;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });