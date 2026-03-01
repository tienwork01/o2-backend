// prisma/seed.ts
// import { faker } from "@faker-js/faker";
import { OptionType, PermissionNameType, Prisma, PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import './21_seed_permission_screen.ts';

import { REPORT_TYPES, TITLES, VIP_SERVICE_TYPES } from '../src/constants/common.constant';

// initialize Prisma Client
const prisma = new PrismaClient();

async function createReportTypes() {
    const reportTypes: Prisma.ReportServiceReportTypeUncheckedCreateInput[] = [
        {
            platformId: 1,
            code: REPORT_TYPES.REPORT_TYPE_1.code,
            name: REPORT_TYPES.REPORT_TYPE_1.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.REPORT_TYPE_2.code,
            name: REPORT_TYPES.REPORT_TYPE_2.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.REPORT_TYPE_3.code,
            name: REPORT_TYPES.REPORT_TYPE_3.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.REPORT_TYPE_4.code,
            name: REPORT_TYPES.REPORT_TYPE_4.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.DETAIL_COMMISSION_SALE.code,
            name: REPORT_TYPES.DETAIL_COMMISSION_SALE.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.code,
            name: REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER.code,
            name: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code,
            name: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT.code,
            name: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.CLINIC_USAGE.code,
            name: REPORT_TYPES.CLINIC_USAGE.name,
        },
        {
            platformId: 1,
            code: REPORT_TYPES.STAFF_CLINIC_USAGE.code,
            name: REPORT_TYPES.STAFF_CLINIC_USAGE.name,
        },
    ]

    const createdReportTypes = await prisma.reportServiceReportType.createMany({
        data: reportTypes,
        skipDuplicates: true,
    });

    console.log(`Seeding ${createdReportTypes.count} report types completed.`);
}

async function createVipServiceTypes() {
    const types: Prisma.ReportServiceVipServiceTypeUncheckedCreateInput[] = [
        {
            platformId: 1,
            code: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            name: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.name,
            highlight: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.highlight
        },
        {
            platformId: 1,
            code: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            name: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.name,
            highlight: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.highlight
        },
        {
            platformId: 1,
            code: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            name: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.name,
            highlight: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.highlight
        },
        {
            platformId: 1,
            code: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_4.code,
            name: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_4.name,
            highlight: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_4.highlight
        },
    ]

    const createdTypes = await prisma.reportServiceVipServiceType.createMany({
        data: types,
        skipDuplicates: true,
    });

    console.log(`Seeding ${createdTypes.count} vip service types completed.`);
}

async function createVipServicesAndVipServiceCommissions() {
    const vipServices = [
        {
            name: 'LASER trẻ hóa da và hỗ trợ thu nhỏ lỗ chân lông lần 1', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trẻ hóa da và hỗ trợ thu nhỏ lỗ chân lông lần 2', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trẻ hóa da và hỗ trợ thu nhỏ lỗ chân lông lần 3', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trẻ hóa da và hỗ trợ thu nhỏ lỗ chân lông lần 4', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trị sẹo rỗ lần 1', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trị sẹo rỗ lần 2', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trị sẹo rỗ lần 3', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trị sẹo rỗ lần 4', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trị sẹo rỗ lần 5', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trị sẹo rỗ lần 6', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'LASER trị sẹo rỗ lần 7', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'Lăn kim trị sẹo rỗ lần 1', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'Lăn kim trị sẹo rỗ lần 2', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'Lăn kim trị sẹo rỗ lần 3', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'Lăn kim trị sẹo rỗ lần 4', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'Lăn kim trị sẹo rỗ lần 5', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'Lăn kim trị sẹo rỗ lần 6', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'Lăn kim trị sẹo rỗ lần 7', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
            commissionAmount: {
                firstOrder: 100000,
                firstOrderInVipServiceTypes: 30000,
                rebuy: 30000,
            }
        },
        {
            name: 'Peel điều trị mụn', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'Peel điều trị thâm', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'Peel điều trị mụn kết hợp trị thâm, giảm nhờn', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'Peel trắng sáng và trẻ hóa da', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        // {
        //   name: 'Combo 4: Sạch mụn và điều trị mụn, thâm', typeCode: 'Combo',
        //   commissionAmount: {
        //     firstOrder: 0,
        //     firstOrderInVipServiceTypes: 15000,
        //     rebuy: 10000,
        //   }
        // },
        {
            name: 'Peel nửa lưng/ ngực/ 2 cánh tay (1 trong 3)', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'Peel toàn lưng/ toàn ngực bụng (1 trong 2)', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'Peel combo 1: Toàn lưng/ toàn ngực, bụng + nửa lưng/ngực/cánh tay', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'Peel combo 2: Toàn lưng và toàn ngực bụng', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_2.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'IPL điều trị mụn và kiểm soát nhờn', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'IPL điều trị hồng ban do mụn', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'IPL điều trị mụn - nửa lưng/ ngực/ cánh tay (1 trong 3)', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'IPL điều trị mụn - toàn lưng', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'IPL điều trị mụn - combo nửa lưng/ cánh tay/ bụng + toàn lưng', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'IPL điều trị hồng ban do mụn - nửa lưng/ ngực/ cánh tay (1 trong 3)', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'IPL điều trị hồng ban do mụn - toàn lưng', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'IPL điều trị hồng ban do mụn - combo nửa lưng/ cánh tay/ bụng + toàn lưng', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_3.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'LKN trắng sáng da, se khít lỗ chân lông', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_4.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        },
        {
            name: 'LKN cấp ẩm và tái tạo da', typeCode: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_4.code,
            commissionAmount: {
                firstOrder: 0,
                firstOrderInVipServiceTypes: 15000,
                rebuy: 10000,
            }
        }
    ];

    const products = await prisma.productServiceProduct.findMany({
        where: {
            name: {
                in: vipServices.map((item) => item.name)
            }
        }
    })

    const vipServiceTypes = await prisma.reportServiceVipServiceType.findMany();

    const defaultReportType = await prisma.reportServiceReportType.findFirst({
        where: {
            code: REPORT_TYPES.REPORT_TYPE_2.code
        }
    })

    const uomCategories = await prisma.cateServiceCategory.findMany({
        where: {
            categoryType: 'unit_of_measurement'
        }
    })

    const uomNameMapping = uomCategories.reduce((acc, item) => {
        acc[item.id] = item.name;
        return acc;
    }, {});

    const promises = vipServices.map((item) => {
        const product = products.find((product) => product.name === item.name);

        const vipServiceType = vipServiceTypes.find((type) => type.code === item.typeCode);

        const data = {
            platformId: 1,
            productId: product?.id ?? 0,
            productName: product?.name ?? '',
            sku: product?.sku ?? '',
            uomId: product?.uomId ?? 0,
            uomName: product?.uomId ? uomNameMapping[product?.uomId] : '',
            type: vipServiceType?.id ?? 0,
            commissions: {
                createMany: {
                    data: [
                        {
                            platformId: 1,
                            reportId: defaultReportType?.id ?? 0,
                            commissionAmount: item.commissionAmount.firstOrder,
                        },
                        {
                            platformId: 1,
                            reportId: defaultReportType?.id ?? 0,
                            commissionAmount: item.commissionAmount.firstOrderInVipServiceTypes,
                        },
                        {
                            platformId: 1,
                            reportId: defaultReportType?.id ?? 0,
                            commissionAmount: item.commissionAmount.rebuy,
                        },
                    ],
                    skipDuplicates: true,
                }
            }
        }

        return prisma.reportServiceVipService.upsert({
            where: {
                platformId_productId: {
                    platformId: data.platformId,
                    productId: data.productId
                }
            },
            create: data,
            update: data
        }).catch((e) => {
            console.log(e)
            console.log()
            console.log(`Error seeding vip service ${item.name}: `);
        });
    });

    const result = await Promise.all(promises);

    console.log(result)

    console.log(`Seeding ${result.length} vip services and vip service commissions completed.`);
}

async function createCommissionTitles() {
    const reportTypes = await prisma.reportServiceReportType.findMany();

    const titleCategories = await prisma.cateServiceCategory.findMany({
        where: {
            categoryType: 'title'
        }
    });

    const reportIdMapping = reportTypes.reduce((acc, item) => {
        acc[item.code] = item.id;
        return acc;
    }, {});

    const titleIdMapping = titleCategories.reduce((acc, item) => {
        acc[item.name] = item.id;
        return acc;
    }, {});

    const DEFAULT_DATA = [
        // REPORT_TYPE_1
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_1.code,
            titleName: TITLES.PHARMACIST_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_1.code,
            titleName: TITLES.PHARMACIST,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_1.code,
            titleName: TITLES.PHARMACIST_MED,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_1.code,
            titleName: TITLES.PHARMACIST_MED_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_1.code,
            titleName: TITLES.SALES_PERSON,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_1.code,
            titleName: TITLES.CUSTOMER_CARE,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_1.code,
            titleName: TITLES.SALES_ADMIN,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_1.code,
            titleName: TITLES.SALES,
        },
        // REPORT_TYPE_2
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_2.code,
            titleName: TITLES.PHARMACIST_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_2.code,
            titleName: TITLES.PHARMACIST,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_2.code,
            titleName: TITLES.PHARMACIST_MED,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_2.code,
            titleName: TITLES.PHARMACIST_MED_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_2.code,
            titleName: TITLES.SALES_PERSON,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_2.code,
            titleName: TITLES.CUSTOMER_CARE,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_2.code,
            titleName: TITLES.SALES_ADMIN,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_2.code,
            titleName: TITLES.SALES,
        },
        // REPORT_TYPE_3
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_3.code,
            titleName: TITLES.PHARMACIST_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_3.code,
            titleName: TITLES.PHARMACIST,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_3.code,
            titleName: TITLES.PHARMACIST_MED,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_3.code,
            titleName: TITLES.PHARMACIST_MED_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_3.code,
            titleName: TITLES.SALES_PERSON,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_3.code,
            titleName: TITLES.CUSTOMER_CARE,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_3.code,
            titleName: TITLES.SALES_ADMIN,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_3.code,
            titleName: TITLES.SALES,
        },
        // REPORT_TYPE_4
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_4.code,
            titleName: TITLES.PHARMACIST_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.REPORT_TYPE_4.code,
            titleName: TITLES.PHARMACIST,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER.code,
            titleName: TITLES.DOCTOR,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER.code,
            titleName: TITLES.DOCTOR_CHIEF,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT.code,
            titleName: TITLES.DOCTOR,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT.code,
            titleName: TITLES.DOCTOR_CHIEF,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code,
            titleName: TITLES.DOCTOR,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code,
            titleName: TITLES.DOCTOR_CHIEF,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.CLINIC_USAGE.code,
            titleName: TITLES.NURSE,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.CLINIC_USAGE.code,
            titleName: TITLES.NURSE_CHIEF,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.STAFF_CLINIC_USAGE.code,
            titleName: TITLES.NURSE,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.STAFF_CLINIC_USAGE.code,
            titleName: TITLES.NURSE_CHIEF,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.DETAIL_COMMISSION_SALE.code,
            titleName: TITLES.CUSTOMER_CARE,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.DETAIL_COMMISSION_SALE.code,
            titleName: TITLES.SALES_ADMIN,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.DETAIL_COMMISSION_SALE.code,
            titleName: TITLES.SALES,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.code,
            titleName: TITLES.PHARMACIST,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.code,
            titleName: TITLES.PHARMACIST_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.code,
            titleName: TITLES.PHARMACIST_MED,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.code,
            titleName: TITLES.PHARMACIST_MED_SUB,
        },
        {
            platformId: 1,
            reportCode: REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.code,
            titleName: TITLES.SALES_PERSON,
        },
    ]

    const data: Prisma.ReportServiceCommissionTitleUncheckedCreateInput[] = DEFAULT_DATA.map((item) => ({
        platformId: item.platformId,
        reportId: reportIdMapping[item.reportCode],
        titleId: titleIdMapping[item.titleName] ?? 0,
    }));

    const result = await prisma.reportServiceCommissionTitle.createMany({
        data,
        skipDuplicates: true,
    });

    console.log(`Seeding ${result.count} commission titles completed.`);
}

async function createCommissionOrderAmounts() {
    const defaultReportType = await prisma.reportServiceReportType.findFirst({
        where: {
            code: REPORT_TYPES.REPORT_TYPE_1.code
        }
    })

    const data: Prisma.ReportServiceCommissionOrderAmountUncheckedCreateInput[] = [
        {
            platformId: 1,
            minAmount: 0,
            maxAmount: 400000,
            reportId: defaultReportType?.id ?? 0,
            commissionAmount: 5000
        },
        {
            platformId: 1,
            minAmount: 400000,
            maxAmount: 800000,
            reportId: defaultReportType?.id ?? 0,
            commissionAmount: 5000
        },
        {
            platformId: 1,
            minAmount: 800000,
            maxAmount: 1000000000,
            reportId: defaultReportType?.id ?? 0,
            commissionAmount: 5000
        },
    ]

    const result = await prisma.reportServiceCommissionOrderAmount.createMany({
        data,
        skipDuplicates: true,
    });

    console.log(`Seeding ${result.count} commission order amounts completed.`);
}

async function createVipServiceUnits() {
    const DEFAULT_DATA = [
        {
            platformId: 1,
            minPriceAfterDiscount: 0,
            maxPriceAfterDiscount: 250000,
            unit: 0.5,
        },
        {
            platformId: 1,
            minPriceAfterDiscount: 250000,
            maxPriceAfterDiscount: 600000,
            unit: 1,
        },
        {
            platformId: 1,
            minPriceAfterDiscount: 600000,
            maxPriceAfterDiscount: 1000000,
            unit: 1.5,
        },
        {
            platformId: 1,
            minPriceAfterDiscount: 1000000,
            maxPriceAfterDiscount: null,
            unit: 2,
        },
    ];

    let count = 0;

    for (const unit of DEFAULT_DATA) {
        const found = await prisma.reportServiceVipServiceUnit.findFirst({
            where: {
                platformId: unit.platformId,
                minPriceAfterDiscount: unit.minPriceAfterDiscount,
                unit: unit.unit,
                ...(unit.maxPriceAfterDiscount ? { maxPriceAfterDiscount: unit.maxPriceAfterDiscount } : { maxPriceAfterDiscount: null })
            }
        })

        if (!found) {
            await prisma.reportServiceVipServiceUnit.create({
                data: unit
            })
            count += 1
        }
    }

    console.log(`Seeding ${count} vip service unit completed.`);
}

async function createVipServiceTypeCommissionAmounts() {
    //   const reportFirstOrderCommission = await prisma.reportServiceReportType.findFirstOrThrow({
    //     where: {
    //       code: REPORT_TYPES.REPORT_TYPE_4.code
    //     }
    //   })

    const reportTypes = await prisma.reportServiceReportType.findMany({

    })

    const reportTypeMapping: Record<string, number> = reportTypes.reduce((acc, cur) => ({
        ...acc,
        [cur.code]: cur.id
    }), {})

    const vipServiceTypes = await prisma.reportServiceVipServiceType.findMany({
        // where: {
        //   code: VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code
        // }
    })

    const vipServiceTypeMapping: Record<string, number> = vipServiceTypes.reduce((acc, cur) => ({
        ...acc,
        [cur.code]: cur.id
    }), {})

    const vipServiceTypeCommissionAmounts = await prisma.reportServiceVipServiceTypeCommissionAmounts.createMany(
        {
            data: [
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_2,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_1,
                    commissionAmount: 100000
                },
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_3,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_1,
                    commissionAmount: 300000
                },
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_3,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_2,
                    commissionAmount: 15000
                },
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_3,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_3,
                    commissionAmount: 15000
                },
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_3,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_4,
                    commissionAmount: 15000
                },
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_4,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_1,
                    commissionAmount: 30000
                },
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_4,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_2,
                    commissionAmount: 10000
                },
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_4,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_3,
                    commissionAmount: 10000
                },
                {
                    platformId: 1,
                    reportId: reportTypeMapping.REPORT_TYPE_4,
                    serviceTypeId: vipServiceTypeMapping.VIP_SERVICE_TYPE_4,
                    commissionAmount: 10000
                },
            ],
            skipDuplicates: true,
        }
    )

    console.log(`Seeding ${vipServiceTypeCommissionAmounts.count} vip service types commission amount completed.`);
}

async function main() {
    //   await createReportTypes();
    await createCommissionTitles();
    //   await createVipServiceTypes();
    //   await createVipServicesAndVipServiceCommissions();
    //   await createCommissionOrderAmounts();
    //   await createVipServiceUnits();
    //   await createVipServiceTypeCommissionAmounts();
}

// execute the main function
main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        // close Prisma Client at the end
        await prisma.$disconnect();
    });
