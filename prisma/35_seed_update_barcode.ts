import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// initialize Prisma Client
const prisma = new PrismaClient();

async function main() {
    // Tạo stream để ghi log
    const logStream = fs.createWriteStream(path.join(__dirname, '../logs/update_barcode.log'), { flags: 'a' });

    // Ghi thời gian bắt đầu
    logStream.write(`\n=== Bắt đầu cập nhật barcode: ${new Date().toISOString()} ===\n`);

    const barcodes = await prisma.warehouseServiceBarcode.findMany({
        where: {
            barcode: {
                gt: "99999999999"
            },
        }
    });

    for (const barcode of barcodes) {
        try {
            const hash = crypto.createHash('sha256')
                .update(barcode.barcode)
                .digest('hex')
                .substring(0, 11)
                .toUpperCase();

            logStream.write(`Barcode old: ${barcode.barcode}, barcode new: ${hash}\n`);

            await prisma.warehouseServiceBarcode.update({
                where: { id: barcode.id },
                data: { barcode: hash }
            });
        } catch (error) {
            const errorMessage = `Lỗi khi cập nhật barcode ${barcode.barcode}: ${error}\n`;
            console.error(errorMessage);
            logStream.write(errorMessage);
        }
    }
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
