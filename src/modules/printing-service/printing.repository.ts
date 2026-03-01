import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class PrintingRepository {
  constructor(private readonly prisma: PrismaService) { }

  async createPrinter(input: Prisma.PrintingServicePrinterCreateArgs) {
    return this.prisma.printingServicePrinter.create(input);
  }

  async getPrinterByUserId(platformId: number, userId: number) {
    return this.prisma.printingServicePrinter.findFirst({
      where: {
        userId,
        platformId,
      },
    });
  }

  async getAllPrinters(platformId: number) {
    return this.prisma.printingServicePrinter.findMany({
      where: {
        platformId,
      },
    });
  }

  async updatePrinter(input: Prisma.PrintingServicePrinterUpdateArgs) {
    return this.prisma.printingServicePrinter.update(input);
  }

  async getPrinterById(platformId: number, printerId: number) {
    return this.prisma.printingServicePrinter.findFirst({
      where: {
        id: printerId,
        platformId,
      },
    });
  }

  async checkPrinterExistsById(platformId: number, printerId: number) : Promise<boolean> {
    const printer = await this.prisma.printingServicePrinter.findFirst({
      where: {
        id: printerId,
        platformId,
      },
    });

    return !!printer;
  }

  async checkPrinterExistsByName(platformId: number, name: string) {
    const printer = await this.prisma.printingServicePrinter.findFirst({
      where: {
        name,
        platformId,
      },
    });

    return !!printer;
  }

  async createPrintRequest(input: Prisma.PrintingServicePrintRequestCreateArgs) {
    return this.prisma.printingServicePrintRequest.create(input);
  }
}
