import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {

  const workShifts: Prisma.ScheduleServiceShiftUncheckedCreateInput[] = [];
  const startTime = new Date('2024-02-07T08:00:00.218Z');
  let currentTime = new Date(startTime);

  while (currentTime < new Date('2024-02-07T18:00:00.218Z')) {
    const endTime = new Date(currentTime.getTime() + 60 * 60000);

    const shift: Prisma.ScheduleServiceShiftUncheckedCreateInput= {
      platformId: 1,
      start: currentTime.toISOString(),
      end: endTime.toISOString(),
      isActive: true,
    };

    workShifts.push(shift);
    currentTime = endTime;
  }

  const createdWorkShifts = await prisma.scheduleServiceShift.createMany({
    data: workShifts,
    skipDuplicates: true,
  });

  console.log(`Seeding ${createdWorkShifts.count} Work Shifts completed.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
