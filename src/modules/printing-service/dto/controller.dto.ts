import {
  IsBoolean,
  IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString,
} from 'class-validator';

export namespace Controller {
  export class Printer {
    id: number;

    name: string;

    isOnline: boolean;

    createdAt: Date;

    updatedAt: Date;
  }

  export class IdentifyPrinterResponse {
    printer: Printer | null;
  }

  export class GetPrintersResponse {
    platformId: number;

    printers: Printer[];

    total: number;
  }

  export class RegisterPrinterRequest {
    @IsNotEmpty()
    @IsString()
      name: string;
  }

  export class RegisterPrinterResponse {
    id: number;

    name: string;

    platformId: number;

    isOnline: boolean;

    createdAt: Date;

    updatedAt: Date;
  }

  export class UpdatePrinterRequest {
    @IsOptional()
    @IsString()
      name?: string;

    @IsOptional()
    @IsBoolean()
      isOnline?: boolean;
  }

  export class UpdatePrinterResponse {
    printer: Printer;
  }

  export class PrintRequestRequest {
    @IsNotEmpty()
    @IsNumber()
      printerId: number;

    @IsNotEmpty()
    @IsEnum(['barcode'])
      type: string;

    @IsNotEmpty()
    @IsString()
      data: string;
  }

  export class PrintRequestResponse {
    requestId: number;

    platformId : number;

    printerId: number;

    type: string;

    data: string;
  }

  export class SignRequest {
    @IsNotEmpty()
    @IsString()
      request: string;
  }
}
