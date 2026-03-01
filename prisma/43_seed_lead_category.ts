import { CategoryType, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const PLATFORM_ID = 1;

type CategorySeedItem = {
    name: string;
    color?: string | null;
};

async function upsertCateServiceCategory(item: CategorySeedItem, categoryType: CategoryType) {
    const existing = await prisma.cateServiceCategory.findFirst({
        where: {
            platformId: PLATFORM_ID,
            categoryType,
            name: item.name,
        },
    });

    if (existing) {
        console.log(`Skip cate ${item.name} for ${categoryType} (already exists).`);
        return;
    }

    const payload = {
        platformId: PLATFORM_ID,
        name: item.name,
        color: item.color ?? null,
        categoryType,
        isActive: true,
    };

    await prisma.cateServiceCategory.create({
        data: payload,
    });
    console.log(`Create cate ${item.name} for ${categoryType}.`);
}

// ===============================
// 1. LEAD CATEGORY
// ===============================
async function syncLeadCategory() {
    const list: CategorySeedItem[] = [
        { name: 'Cần tư vấn', color: '#FD664E' },
        { name: 'Chốt hẹn ngay', color: '#FF974D' },
        { name: 'Dịch vụ khác', color: '#BABFC5' },
        { name: 'Spam', color: '#BABFC5' },
    ];

    for (const item of list) {
        await upsertCateServiceCategory(item, CategoryType.lead_category);
    }
}

// ===============================
// 2. ISSUE OF INTEREST
// ===============================
async function syncIssueOfInterest() {
    const list: CategorySeedItem[] = [
        { name: 'Chi phí' },
        { name: 'Hiệu quả' },
        { name: 'Phương pháp' },
        { name: 'Thời gian' },
    ];

    for (const item of list) {
        await upsertCateServiceCategory(item, CategoryType.lead_issue_of_interest);
    }
}

// ===============================
// 3. ACNE TYPE
// ===============================
async function syncAcneType() {
    const list: CategorySeedItem[] = [
        { name: 'Mụn ẩn' },
        { name: 'Mụn đầu đen' },
        { name: 'Mụn viêm' },
        { name: 'Thâm mụn' },
        { name: 'Mụn lưng' },
        { name: 'Mụn hỗn hợp' },
        { name: 'Sẹo rỗ' },
    ];

    for (const item of list) {
        await upsertCateServiceCategory(item, CategoryType.lead_acne_type);
    }
}

// ===============================
// 4. SKIN TYPE
// ===============================
async function syncSkinType() {
    const list: CategorySeedItem[] = [
        { name: 'Da dầu' },
        { name: 'Da dầu, nhạy cảm' },
        { name: 'Da hỗn hợp' },
        { name: 'Da nhạy cảm' },
        { name: 'Da thường' },
    ];

    for (const item of list) {
        await upsertCateServiceCategory(item, CategoryType.lead_skin_type);
    }
}

// ===============================
// 5. SOURCE PAGE
// ===============================
async function syncSourcePage() {
    const list: CategorySeedItem[] = [
        { name: 'Quận 3' },
        { name: 'Bình Thạnh' },
        { name: 'Gò Vấp' },
        { name: 'Thủ Đức' },
        { name: 'Cần Thơ' },
        { name: 'O2 SKIN' },
        { name: 'Tư vấn' },
    ];

    for (const item of list) {
        await upsertCateServiceCategory(item, CategoryType.lead_source_page);
    }
}

// ===============================
// RUN ALL
// ===============================
async function main() {
    await syncLeadCategory();
    await syncIssueOfInterest();
    await syncAcneType();
    await syncSkinType();
    await syncSourcePage();
}

main()
    .catch((e) => {
        throw e;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
