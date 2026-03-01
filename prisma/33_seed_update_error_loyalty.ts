// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { create } from "domain";

// initialize Prisma Client
const prisma = new PrismaClient();

async function main() {
    // Tạo stream để ghi log
    const logStream = fs.createWriteStream(path.join(__dirname, './logs/update_loyalty.log'), { flags: 'a' });
    
    // Ghi thời gian bắt đầu
    logStream.write(`\n=== Bắt đầu cập nhật điểm loyalty: ${new Date().toISOString()} ===\n`);

    // Đường dẫn tới file CSV
    const csvFilePath = path.join(__dirname, "./data/updateErrorLoyalty.csv");

    // Mảng chứa dữ liệu từ file CSV
    const dataArray: any[] = [];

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

    // Update loyalty point
    for (const record of dataArray) {
        const { customer_id, amount } = record;
        try {
            const oldLoyaltyPoint = await prisma.customerServiceCustomer.findUnique({
                where: { id: parseInt(customer_id) },
                select: { loyaltyPoint: true, id: true }
            });

            await prisma.customerServiceCustomer.update({
                where: { id: parseInt(customer_id) },
                data: { 
                    loyaltyPoint: {
                        decrement: parseInt(amount)
                    }
                }
            });

            const newLoyaltyPoint = await prisma.customerServiceCustomer.findUnique({
                where: { id: parseInt(customer_id) },
                select: { loyaltyPoint: true, id: true }
            });

            const logMessage = `Customer ${oldLoyaltyPoint?.id} - Old: ${oldLoyaltyPoint?.loyaltyPoint} - New: ${newLoyaltyPoint?.loyaltyPoint}\n`;
            console.log(logMessage);
            logStream.write(logMessage);
        } catch (error) {
            const errorMessage = `Lỗi khi cập nhật customer ${customer_id}: ${error}\n`;
            console.error(errorMessage);
            logStream.write(errorMessage);
        }
    }

    // Ghi thời gian kết thúc
    logStream.write(`=== Kết thúc cập nhật điểm loyalty: ${new Date().toISOString()} ===\n`);
    logStream.end();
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
