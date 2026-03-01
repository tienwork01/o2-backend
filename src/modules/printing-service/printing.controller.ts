import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Controller as Api } from './dto/controller.dto';
import { PrintingService } from './printing.service';

@Controller('printers')
@ApiTags('Printers')
export class PrintingController {
  constructor(private readonly printingService: PrintingService) { }

  @Get()
  @Permissions([Permission.GET_PRINTERS])
  @AuthClaims()
  async getPrinters(@GetUser() user: GetUserDto): Promise<Api.GetPrintersResponse> {
    return this.printingService.getPrinters(user.platformId);
  }

  @Get('identify')
  @Permissions([Permission.GET_PRINTERS])
  @AuthClaims()
  async idenifyPrinter(@GetUser() user: GetUserDto): Promise<Api.IdentifyPrinterResponse> {
    const printer = await this.printingService.identifyCurrentPrinter({
      platformId: user.platformId,
      userId: user.id,
    });

    return {
      printer,
    };
  }

  @Post('register')
  @Permissions([Permission.CREATE_PRINTER])
  @AuthClaims()
  async registerPrinter(@GetUser() user: GetUserDto, @Body() request: Api.RegisterPrinterRequest): Promise<Api.RegisterPrinterResponse> {
    return this.printingService.registerPrinter({
      platformId: user.platformId,
      userId: user.id,
      name: request.name,
    });
  }

  @Patch(':id')
  @Permissions([Permission.CREATE_PRINTER])
  @AuthClaims()
  async updatePrinter(
    @GetUser() user: GetUserDto,
      @Param('id', ParseIntPipe) id: number, @Body()
      request: Api.UpdatePrinterRequest,
  ): Promise<Api.RegisterPrinterResponse> {
    return this.printingService.updatePrinter({
      platformId: user.platformId,
      printerId: id,
      isOnline: request.isOnline,
      name: request.name,
    });
  }

  @Post('request-print')
  @AuthClaims()
  async requestPrint(@GetUser() user: GetUserDto, @Body() request: Api.PrintRequestRequest): Promise<Api.PrintRequestResponse> {
    return this.printingService.requestPrint({
      platformId: user.platformId,
      printerId: request.printerId,
      type: request.type,
      data: request.data,
    });
  }

  @Get('certificate')
  getCertificate(): string {
    return this.printingService.getCertificate();
  }

  @Post('sign')
  signRequest(@Body() request: Api.SignRequest): string {
    return this.printingService.signRequest(request.request);
  }
}
