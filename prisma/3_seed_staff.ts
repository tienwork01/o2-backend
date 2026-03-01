import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';
import * as bcrypt from 'bcryptjs';
import { getCategoryIds } from './helpers';

const NUMBER_OF_STAFFS = 10000;

const prisma = new PrismaClient();

function randomValidId(ids: number[]) {
  return ids[faker.number.int({ min: 0, max: ids.length - 1 })]
}

async function main() {
  const password = await bcrypt.hash('123456', 10);

  const branchIds = await getCategoryIds(prisma.authServiceCategory, 'branch');

  const titleIds = await getCategoryIds(prisma.authServiceCategory, 'title');

  const warehouseIds = await getCategoryIds(prisma.authServiceCategory, 'warehouse');

  const departmentIds = await getCategoryIds(prisma.authServiceCategory, 'department');

  const roleIds = (await prisma.authServiceRole.findMany({
    select: {
      id: true
    },
  })).map(item => item.id);


  for (let i = 0; i < NUMBER_OF_STAFFS; i ++) {
    const newStaff = {
      platformId: 1,
      phone: faker.helpers.replaceSymbols('0#########'),
      name: faker.person.fullName(),
      password,
      email: faker.internet.email(),
      avatarUrl: faker.image.avatarGitHub(),
      userRoles: {
        create: [
          {
            platformId: 1,
            roleId: randomValidId(roleIds),
          },
        ],
      },
      userCategories: {
        create: [
          { platformId: 1, categoryId: randomValidId(branchIds)},
          { platformId: 1, categoryId: randomValidId(titleIds) },
          { platformId: 1, categoryId: randomValidId(warehouseIds) },
          { platformId: 1, categoryId: randomValidId(departmentIds) },
        ],
      },
    }

    const existedUser = await prisma.authServiceUser.findFirst({
      where: {
        phone: newStaff.phone,
      },
    });

    if (!existedUser) {
      await prisma.authServiceUser.create({
        data: newStaff,
      });
    }
  }

  console.log(`Seeding ${NUMBER_OF_STAFFS} staff users completed.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
