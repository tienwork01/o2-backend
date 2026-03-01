import { CategoryType, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PLATFORM_ID = 1;

async function syncStatus() {
    const listStatus = [
        {
            name: "Mới liên hệ",
            titleName: 'Sales Admin',
            color: '#FD664E'
        },
        {
            name: 'Đã đặt hẹn',
            titleName: 'Tele Sale',
            color: '#8F97EF'
        },
        {
            name: 'Chăm sóc lại',
            titleName: 'CSKH'
        },
        {
            name: 'Đang nhắc hẹn',
            titleName: 'Tele Sale',
            color: '#FF974D'
        },
        {
            name: 'Đã nhắc hẹn',
            titleName: 'Tele Sale'
        },
        {
            name: 'Tư vấn lại',
            titleName: 'Tele Sale'
        },
        {
            name: 'Thất bại',
            color: '#FD664E'
        },
        {
            name: 'Đã đến',
            color: '#55C38C'
        },
        {
            name: 'Không đến',
            titleName: 'Tele Sale',
            color: '#FD664E'
        }
    ]

    const titles = await prisma.leadServiceCategory.findMany({
        where: {
            categoryType: CategoryType.title,
            isActive: true,
            platformId: PLATFORM_ID
        }
    })

    // Create a map of title names to IDs
    const titleMap = new Map();
    titles.forEach(title => {
        if (title) {
            titleMap.set(title.name, title.id);
        }
    });

    // Prepare data for createMany
    const statusData = listStatus.map(item => ({
        name: item.name,
        color: item.color || null,
        platformId: PLATFORM_ID,
        titleId: item.titleName ? titleMap.get(item.titleName) : null
    }));

    await prisma.leadServiceStatus.updateMany({
        where: {
            platformId: PLATFORM_ID
        },
        data: {
            isActive: false
        }
    })

    await prisma.leadServiceStatus.createMany({
        data: statusData,
        skipDuplicates: true
    })
}

async function syncStatusWorkflow() {
    const transitions = [
        {
            fromStatusName: "Mới liên hệ",
            toStatusName: "Đã đặt hẹn"
        },
        {
            fromStatusName: "Mới liên hệ",
            toStatusName: "Chăm sóc lại"
        },
        {
            fromStatusName: "Chăm sóc lại",
            toStatusName: "Đã đặt hẹn"
        },
        {
            fromStatusName: "Đã đặt hẹn",
            toStatusName: "Đang nhắc hẹn"
        },
        {
            fromStatusName: "Đang nhắc hẹn",
            toStatusName: "Đã nhắc hẹn"
        },
        {
            fromStatusName: "Đang nhắc hẹn",
            toStatusName: "Tư vấn lại"
        },
        {
            fromStatusName: "Đã nhắc hẹn",
            toStatusName: "Đã đến"
        },
        {
            fromStatusName: "Đã nhắc hẹn",
            toStatusName: "Không đến"
        },
        {
            fromStatusName: "Không đến",
            toStatusName: "Tư vấn lại"
        },
        {
            fromStatusName: "Tư vấn lại",
            toStatusName: "Thất bại"
        }
    ]
    
    // Get all statuses from database
    const statuses = await prisma.leadServiceStatus.findMany({
        where: {
            platformId: PLATFORM_ID,
            isActive: true
        }
    });

    // Create a map of status names to IDs
    const statusMap = new Map();
    statuses.forEach(status => {
        if (status) {
            statusMap.set(status.name, status.id);
        }
    });

    // Create workflow if it doesn't exist
    let workflow = await prisma.leadServiceStatusWorkflow.findFirst({
        where: {
            platformId: PLATFORM_ID
        }
    });

    if (!workflow) {
        workflow = await prisma.leadServiceStatusWorkflow.create({
            data: {
                platformId: PLATFORM_ID,
                isActive: true
            }
        });
    }

    // Process each transition
    for (const transition of transitions) {
        const fromStatusId = statusMap.get(transition.fromStatusName);
        const toStatusId = statusMap.get(transition.toStatusName);

        // Skip if either status ID is not found
        if (!fromStatusId || !toStatusId) {
            console.log(`Skipping transition from "${transition.fromStatusName}" to "${transition.toStatusName}" due to missing status ID`);
            continue;
        }

        // Create the transition
        try {
            await prisma.leadServiceStatusWorkflowTransition.create({
                data: {
                    workflowId: workflow.id,
                    fromStatusId,
                    toStatusId,
                    platformId: PLATFORM_ID,
                    isActive: true
                }
            });
            console.log(`Created transition from "${transition.fromStatusName}" to "${transition.toStatusName}"`);
        } catch (error) {
            console.log(`Error creating transition from "${transition.fromStatusName}" to "${transition.toStatusName}": ${error.message}`);
        }
    }
}

async function main() {
    await syncStatus()
    await syncStatusWorkflow()
}

main()
    .catch((e) => {
        throw e;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });