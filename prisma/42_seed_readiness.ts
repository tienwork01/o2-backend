import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PLATFORM_ID = 1;

async function syncReadinessCriteria() {
  const listCriteria = [
    {
      name: "Budget (Ngân sách)",
    },
    {
      name: "Authority (Quyền quyết định)",
    },
    {
      name: "Need (Nhu cầu)",
    },
    {
      name: "Timeline (Thời gian)",
    },
  ];

  const criteriaData = listCriteria.map((item) => ({
    name: item.name,
    platformId: PLATFORM_ID,
    isActive: true,
  }));

  await prisma.leadServiceReadinessCriteria.createMany({
    data: criteriaData,
    skipDuplicates: true,
  });
}

async function syncReadinessLevels() {
  const listLevels = [
    {
      name: "Cấp Độ Cao",
      score: 3,
    },
    {
      name: "Cấp Độ Trung Bình",
      score: 2,
    },
    {
      name: "Cấp Độ Thấp",
      score: 1,
    },
  ];

  const levelData = listLevels.map((item) => ({
    name: item.name,
    score: item.score,
    platformId: PLATFORM_ID,
    isActive: true,
  }));

  await prisma.leadServiceReadinessLevel.createMany({
    data: levelData,
    skipDuplicates: true,
  });
}

async function syncReadinessStages() {
  const listStages = [
    {
      name: "Cao",
      minScore: 10,
      maxScore: 12,
      color: '#55C38C',
      nextAction: 'Ưu tiên tối đa, tập trung chăm sóc và chốt lịch hẹn ngay.',
    },
    {
      name: "Trung bình",
      minScore: 6,
      maxScore: 9,
      color: '#659EEA',
      nextAction: 'Cần nuôi dưỡng, cung cấp thêm thông tin giá trị và giữ liên lạc định kỳ để nâng cao nhu cầu và thúc đẩy quyết định.',
    },
    {
      name: "Thấp",
      minScore: 4,
      maxScore: 5,
      color: '#FF974D',
      nextAction: 'Dành ít thời gian hơn, có thể gửi thông tin chung và tập trung nguồn lực cho các khách hàng có điểm số cao hơn.',
    },
  ];

  const stageData = listStages.map((item) => ({
    name: item.name,
    minScore: item.minScore,
    maxScore: item.maxScore,
    nextAction: item.nextAction,
    platformId: PLATFORM_ID,
    isActive: true,
  }));

  await prisma.leadServiceReadinessStage.createMany({
    data: stageData,
    skipDuplicates: true,
  });
}

async function main() {
  await syncReadinessCriteria();
  await syncReadinessLevels();
  await syncReadinessStages();
}

main()
  .catch((e) => {
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

