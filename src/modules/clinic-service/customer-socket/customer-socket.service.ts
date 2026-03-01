import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';
import { CustomerSocketMessage } from './dto/customer-socket-message.dto';

@Injectable()
export class CustomerSocketService {
  readonly logger = new Logger(CustomerSocketService.name);

  private server: Server;

  setServer(server: Server): void {
    this.server = server;
  }

  sendToCustomer<T = unknown>(customerId: number, event: string, data: CustomerSocketMessage<T>): void {
    if (!this.server) {
      this.logger.warn('Socket.IO server not initialized');
      return;
    }

    const roomName = `customer_${customerId}`;
    this.server.to(roomName).emit(event, data);
  }

  async sendToCustomers<T = unknown>(customerIds: number[], event: string, data: CustomerSocketMessage<T>): Promise<void> {
    customerIds.forEach((customerId) => {
      this.sendToCustomer(customerId, event, data);
    });
  }

  async isCustomerOnline(customerId: number): Promise<boolean> {
    if (!this.server) return false;
    const roomName = `customer_${customerId}`;
    try {
      // Use adapter.rooms to check if room exists and has sockets (faster than fetchSockets)
      const room = this.server.sockets.adapter.rooms.get(roomName);
      return room !== undefined && room.size > 0;
    } catch (error) {
      this.logger.warn(`Failed to check if customer ${customerId} is online: ${error.message}`);
      return false;
    }
  }
}
