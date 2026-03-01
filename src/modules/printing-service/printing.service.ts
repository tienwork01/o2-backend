import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Injectable, Logger } from '@nestjs/common';
import { PrinterStatus } from '@prisma/client';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { Service } from './dto/service.dto';
import { PrintingRepository } from './printing.repository';
import { SocketConnectionGateway } from './socket-connections/socket-connection.gateway';

@Injectable()
export class PrintingService {
  private readonly certificatePath: string;

  private readonly privateKeyPath: string;

  private readonly logger = new Logger(PrintingService.name);

  constructor(private readonly printingRepository: PrintingRepository, private readonly socketConnectionGateway: SocketConnectionGateway) {
    this.certificatePath = path.join(process.cwd(), 'certificates', 'digital-certificate.txt');
    this.privateKeyPath = path.join(process.cwd(), 'certificates', 'private-key.pem');
  }

  async identifyCurrentPrinter(params: Service.IdentifyCurrentPrinterParams): Promise<Service.IdentifyCurrentPrinterResult> {
    const printer = await this.printingRepository.getPrinterByUserId(params.platformId, params.userId);

    return printer ? {
      id: printer.id,
      name: printer.name,
      platformId: printer.platformId,
      isOnline: this.isOnlineStatus(printer.status),
      createdAt: printer.createdAt,
      updatedAt: printer.updatedAt,
    } : null;
  }

  async registerPrinter(params: Service.RegisterPrinterParams): Promise<Service.RegisterPrinterResult> {
    const isExist = await this.printingRepository.checkPrinterExistsByName(params.platformId, params.name);
    if (isExist) {
      throw new BaseException(Errors.PRINTING.PRINTER_ALREADY_EXISTS);
    }

    const createdPrinter = await this.printingRepository.createPrinter({
      data: {
        platformId: params.platformId,
        name: params.name,
        userId: params.userId,
      },
    });

    return {
      id: createdPrinter.id,
      name: createdPrinter.name,
      platformId: createdPrinter.platformId,
      isOnline: this.isOnlineStatus(createdPrinter.status),
      createdAt: createdPrinter.createdAt,
      updatedAt: createdPrinter.updatedAt,
    };
  }

  async updatePrinter(params: Service.UpdatePrinterParams): Promise<Service.UpdatePrinterResult> {
    const printer = await this.printingRepository.getPrinterById(params.platformId, params.printerId);
    if (!printer) {
      throw new BaseException(Errors.PRINTING.PRINTER_NOT_FOUND);
    }

    let status: PrinterStatus | undefined;
    if (params.isOnline !== undefined) {
      status = params.isOnline ? PrinterStatus.ONLINE : PrinterStatus.OFFLINE;
    }

    const updatedPrinter = await this.printingRepository.updatePrinter({
      where: {
        id: params.printerId,
      },
      data: {
        name: params.name,
        status,
      },
    });

    return {
      id: updatedPrinter.id,
      name: updatedPrinter.name,
      platformId: updatedPrinter.platformId,
      isOnline: this.isOnlineStatus(updatedPrinter.status),
      createdAt: updatedPrinter.createdAt,
      updatedAt: updatedPrinter.updatedAt,
    };
  }

  async getPrinters(platformId: number): Promise<Service.GetPrintersResult> {
    const printers = await this.printingRepository.getAllPrinters(platformId);

    return {
      platformId,
      printers: printers.map((printer) => ({
        id: printer.id,
        name: printer.name,
        platformId: printer.platformId,
        isOnline: this.isOnlineStatus(printer.status),
        createdAt: printer.createdAt,
        updatedAt: printer.updatedAt,
      })),
      total: printers.length,
    };
  }

  async requestPrint(request: Service.PrintRequestRequest): Promise<Service.PrintRequestResponse> {
    const printer = await this.printingRepository.getPrinterById(request.platformId, request.printerId);
    if (!printer) {
      throw new BaseException(Errors.PRINTING.PRINTER_NOT_FOUND);
    }
    if (!this.isOnlineStatus(printer.status)) {
      throw new BaseException(Errors.PRINTING.PRINTER_OFFLINE);
    }

    const createdRequest = await this.printingRepository.createPrintRequest({
      data: {
        platformId: request.platformId,
        printerId: request.printerId,
        data: request.data,
        type: request.type,
      },
    });

    await this.socketConnectionGateway.handlePrint({
      printerId: request.printerId,
      type: request.type,
      data: request.data,
    });

    return {
      requestId: createdRequest.id,
      platformId: createdRequest.platformId,
      printerId: createdRequest.printerId,
      type: request.type,
      data: request.data,
    };
  }

  isOnlineStatus(status: PrinterStatus): boolean {
    return status === PrinterStatus.ONLINE;
  }

  getCertificate(): string {
    try {
      return fs.readFileSync(this.certificatePath, 'utf8');
    } catch (error) {
      throw new BaseException(Errors.PRINTING.CERTIFICATE_NOT_FOUND);
    }
  }

  signRequest(request: string): string {
    try {
      let privateKey: string;
      if (process.env.PRINTER_PRIVATE_KEY) {
        // Handle potential base64 encoded env var or raw newlines
        privateKey = process.env.PRINTER_PRIVATE_KEY.replace(/\\n/g, '\n');
      } else {
        privateKey = fs.readFileSync(this.privateKeyPath, 'utf8');
      }

      this.logger.log(privateKey);

      const signer = crypto.createSign('SHA512');
      signer.update(request);
      signer.end();
      const signature = signer.sign(privateKey, 'base64');

      // Verify that signature matches the certificate
      const certificate = this.getCertificate();
      const verifier = crypto.createVerify('SHA512');
      verifier.update(request);
      const isValid = verifier.verify(certificate, signature, 'base64');

      if (!isValid) {
        this.logger.error('Signature verification failed: Certificate and Private Key do not match');
        throw new BaseException(Errors.PRINTING.SIGNING_ERROR);
      }

      this.logger.log('Signature verified successfully');
      return signature;
    } catch (error) {
      console.log(error);
      throw new BaseException(Errors.PRINTING.SIGNING_ERROR);
    }
  }
}
