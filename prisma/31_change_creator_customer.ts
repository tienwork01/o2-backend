// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { create } from "domain";

// initialize Prisma Client
const prisma = new PrismaClient();

async function main() {
    // Đường dẫn tới file CSV
    const csvFilePath = path.join(__dirname, "./data/data.csv");

    // Mảng chứa dữ liệu từ file CSV
    const dataArray: any[] = [];

    const failedCustomer = [] as number[];

    // Đọc file CSV
    await new Promise<void>((resolve, reject) => {
        fs.createReadStream(csvFilePath)
            .pipe(csv())
            .on("data", (row) => {
                dataArray.push(row);
            })
            .on("end", async () => {
                try {
                    // console.log(dataArray);
                    resolve();
                } catch (err) {
                    reject(err);
                }
            })
            .on("error", (error) => {
                reject(error);
            });
    });

    const creatorInfo = await prisma.authServiceUser.findMany({
        where: {
            id: { in: dataArray.map((item) => Number(item.creatorId)) },
        },
        select: {
            id: true,
            name: true,
            userCategories: {
                select: {
                    category: {
                        select: {
                            id: true,
                        },
                    },
                }, 
                where: {
                    category: {
                        categoryType: 'title',
                    }
                }
            },
        }
    });

    const cleanedData = dataArray.map((item) => {
        const creator = creatorInfo.find((c) => c.id === Number(item.creatorId));
        const creatorCategory = creator?.userCategories[0]?.category.id;
        return {
            ...item,
            creatorName: creator?.name,
            creatorTitleId: creatorCategory,
        };
    });

    for (const item of cleanedData) {
        console.log(item.id);
        const data = {
            creatorId: Number(item.creatorId),
            creatorName: item.creatorName,
            creatorTitleId: item.creatorTitleId === '' ? null : Number(item.creatorTitleId),
        }

        console.log(data);

        const customer = await prisma.customerServiceCustomer.findUnique({
            where: {
                id: Number(item.id),
            }
        });

        if (!customer) {
            console.log(`Customer ${item.id} not found`);
            failedCustomer.push(item.id);
            continue;
        }

        await prisma.customerServiceCustomer.update({
            where: {
                id: Number(item.id),
            },
            data,
        })
    }

    console.log('Failed customer: ', failedCustomer);

    // console.log(cleanedData);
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
