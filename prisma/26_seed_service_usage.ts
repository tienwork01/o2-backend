import { faker } from '@faker-js/faker';
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function createServiceUsage() {
    const visits = await prisma.clinicServiceVisit.findMany({})

    const listServiceUsage: Prisma.ClinicServiceServiceUsageUncheckedCreateInput[] = [];

    for (const visit of visits) {
        const services = await prisma.clinicServiceServiceWallet.findMany({
            where: {
                customerId: visit.customerId
            }
        })

        const randomNumber = faker.number.int({ min: 0, max: 5 })

        for (let i = 0; i <= randomNumber; i++) {
            listServiceUsage.push({
                platformId: 1,
                visitId: visit.id,
                productId: services[faker.number.int({ min: 0, max: services.length - 1 })].id,
                quantity: faker.number.int({ min: 1, max: 5 }),
                status: faker.number.int({ min: 0, max: 1 }) ? 'DONE' : 'CANCELED'
            })
        }

    }

    await prisma.clinicServiceServiceUsage.createMany({
        data: listServiceUsage
    })

    console.log('Finish seeding service usage')
}

async function main() {
    await createServiceUsage()
}

main()
    .catch((e) => {
        throw e;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });