export namespace Service {
  export type Printer = {
    id: number;
    name: string;
    platformId: number;
    isOnline: boolean;
    createdAt: Date;
    updatedAt: Date;
  };

  export type IdentifyCurrentPrinterParams = {
    platformId: number;
    userId: number;
  };

  export type IdentifyCurrentPrinterResult = Printer | null;

  export type GetPrintersResult = {
    platformId: number;
    printers: Printer[];
    total: number;
  };

  export type RegisterPrinterParams = {
    platformId: number;
    userId: number;
    name: string;
  };

  export type RegisterPrinterResult = {
    id: number;
    platformId: number;
    name: string;
    isOnline: boolean;
    createdAt: Date;
    updatedAt: Date;
  };

  export type PrintRequestRequest = {
    platformId: number;
    printerId: number;
    type: string;
    data: string;
  };

  export type PrintRequestResponse = {
    requestId: number;
    platformId: number;
    printerId: number;
    type: string;
    data: string;
  };

  export type UpdatePrinterParams = {
    platformId: number;
    printerId: number;
    name?: string;
    isOnline?: boolean;
  };

  export type UpdatePrinterResult = Printer;
}
