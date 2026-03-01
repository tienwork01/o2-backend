import { Errors } from '@n-constants';
import { AllExceptionFilter, BaseWsException } from '@n-exceptions';
import {
  UseFilters,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  OnGatewayConnection, OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GetMobileCustomerDto } from '@n-dtos';
import { CustomerSocketService } from './customer-socket.service';

interface SocketWithCustomer extends Socket {
  customer: GetMobileCustomerDto;
}

@WebSocketGateway({
  namespace: '/customer',
  path: '/socket.io',
  cors: {
    methods: ['GET', 'POST'],
    allowedHeaders: ['Authorization'],
    credentials: true,
  },
})
@UseFilters(AllExceptionFilter)
export class CustomerSocketGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
    server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly customerSocketService: CustomerSocketService,
  ) { }

  async afterInit(server: Server) {
    this.server = server;
    this.customerSocketService.setServer(server);
  }

  async handleConnection(@ConnectedSocket() client: SocketWithCustomer) {
    if (!client.customer) {
      throw new BaseWsException(Errors.AUTH.INVALID_TOKEN);
    }

    const roomName = `customer_${client.customer.id}`;
    client.join(roomName);
  }

  async handleDisconnect(@ConnectedSocket() client: SocketWithCustomer) {
    if (client.customer) {
      const roomName = `customer_${client.customer.id}`;
      client.leave(roomName);
    }
  }
}
