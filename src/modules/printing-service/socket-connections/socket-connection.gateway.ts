import { Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { AllExceptionFilter, BaseWsException } from '@n-exceptions';
import {
  UseFilters,
} from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection, OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrintingRepository } from '../printing.repository';

interface SocketWithUser extends Socket {
  user: GetUserDto;
}

@WebSocketGateway({
  namespace: '/',
  path: '/socket.io',
  cors: {
    methods: ['GET', 'POST'],
    allowedHeaders: ['Authorization'],
    credentials: true,
  },
})
@UseFilters(AllExceptionFilter)
export class SocketConnectionGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
    server: Server;

  private printers: Record<string, string> = {};

  constructor(
    private readonly printingRepostory: PrintingRepository,
  ) { }

  async afterInit(server: Server) {
    this.server = server;
  }

  async handleConnection(@ConnectedSocket() client: SocketWithUser) {
    if (!client.user) {
      throw new BaseWsException(Errors.AUTH.INVALID_TOKEN);
    }
  }

  async handleDisconnect(@ConnectedSocket() client: SocketWithUser) {
    client.rooms.forEach((room) => {
      client.leave(room);
    });
  }

  @SubscribeMessage('joinPrinters')
  async handleJoinPrinters(@ConnectedSocket() client: SocketWithUser) {
    const printer = await this.printingRepostory.getPrinterByUserId(
      client.user.platformId,
      client.user.id,
    );
    if (!printer) {
      return {
        event: 'joinPrinters',
        data: {
          message: 'Printer not found',
        },
      };
    }

    this.printers[printer.id] = client.id;

    return {
      event: 'joinPrinters',
      data: {
        message: `Successfully join printers ${printer.id}`,
      },
    };
  }

  @SubscribeMessage('leavePrinters')
  async handleLeavePrinters(@ConnectedSocket() client: SocketWithUser) {
    const printer = await this.printingRepostory.getPrinterByUserId(
      client.user.platformId,
      client.user.id,
    );
    if (!printer) {
      return {
        event: 'joinPrinters',
        data: {
          message: 'Printer not found',
        },
      };
    }

    delete this.printers[printer.id];

    return {
      event: 'joinPrinters',
      data: {
        message: `Successfully join printers ${printer.id}`,
      },
    };
  }

  async handlePrint(@MessageBody() dto: { printerId: number, data: string, type: string }) {
    const printerId = this.printers[dto.printerId];
    if (!printerId) {
      return;
    }

    this.server.to(printerId).emit('print', dto);
  }
}
