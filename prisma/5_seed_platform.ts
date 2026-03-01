import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const listPlatforms = [
    {
      id: 1,
      name: 'Công ty O2 SKIN',
      logoUrl: 'https://storage.googleapis.com/upload-xdata/xdata-file/avatar/data-crawled/1706092596504-f715eac1-74bd-4662-983f-b8b80a29e70a.png',
      brandName: 'O2 SKIN',
      taxCode: '13284102341',
      address: '343/5F Đ.Tô Hiến Thành, Phường 13, Quận 10, Thành phố Hồ Chí Minh, Việt Nam',
      email: 'o2skin@gmail.com',
      phone: '0124225325',
    },
  ];

  await prisma.authServicePlatform.createMany({
    data: listPlatforms,
    skipDuplicates: true,
  });

  console.log('Seeding 1 Platform completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
