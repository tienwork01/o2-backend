import { Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { AllExceptionFilter, BaseWsException } from '@n-exceptions';
import {
  UseFilters,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection, OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MoveVisitDto } from './dto/move-visit.dto';
import { SocketConnectionService } from './socket-connection.service';

interface SocketWithUser extends Socket {
  user: GetUserDto;
}

export type BranchEventType = 'moveVisit' | 'updateVisit' | 'deleteVisit' | 'toggleVisit' | 'toggleQueue' | 'updateVisit' | 'newVisit' | 'closeVisit';

export type QueueEventType = 'joinQueue' | 'leaveQueue' | BranchEventType;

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

  constructor(
    private readonly socketConnectionService: SocketConnectionService,
    private readonly jwtService: JwtService,
  ) { }

  async afterInit(server: Server) {
    this.server = server;
  }

  async handleConnection(@ConnectedSocket() client: SocketWithUser) {
    if (!client.user) {
      throw new BaseWsException(Errors.AUTH.INVALID_TOKEN);
    }

    const { user } = client;
    const { id: staffId, branchIds } = user;
    if (!staffId) {
      throw new BaseWsException(Errors.AUTH.INVALID_TOKEN);
    }

    branchIds?.forEach((branchId) => {
      client.join(`branch_${branchId}`);
    });

    return this.socketConnectionService.addSocketConnection({
      socketId: client.id,
      platformId: user?.platformId,
      staffId: +staffId,
    });
  }

  async handleDisconnect(@ConnectedSocket() client: SocketWithUser) {
    client.rooms.forEach((room) => {
      client.leave(room);
    });

    // Remove the socket connection from the database
    return this.socketConnectionService.removeSocketConnection(client.id);
  }

  @SubscribeMessage('joinBranch')
  async handleJoinBranch(@ConnectedSocket() client: SocketWithUser, @MessageBody() dto: { branchId: number }) {
    const { user } = client;
    const { branchIds, id: staffId } = user;

    // Fetch the queues this staff is responsible for
    const staffQueues = await this.socketConnectionService.getStaffQueues(user.platformId, +staffId, dto.branchId);

    // Check if there's a queue with staffTitle.name === 'Điều phối'
    const hasCoordinatorQueue = staffQueues.some((queue) => queue.staffTitle?.name.toLowerCase().includes('điều phối'));

    if (branchIds.includes(dto.branchId)) {
      // If there's a coordinator queue and the branchId is in branchIds, allow joining the branch
      client.join(`branch_${dto.branchId}`);

      if (staffQueues.length) {
        staffQueues.forEach(({ queueId }) => {
          client.join(`queue_${queueId}`);
        });
      }
    } else if (!hasCoordinatorQueue && staffQueues.length) {
      // If there's no coordinator queue, allow joining all staff queues
      staffQueues.forEach(({ queueId }) => {
        client.join(`queue_${queueId}`);
      });
    } else {
      throw new BaseWsException(Errors.AUTH.FORBIDDEN);
    }

    return {
      event: 'joinBranch',
      data: {
        message: `Successfully joined branch ${dto.branchId}`,
      },
    };
  }

  @SubscribeMessage('leaveBranch')
  async handleLeaveBranch(@ConnectedSocket() client: SocketWithUser, @MessageBody() dto: { branchId: number }) {
    const { user } = client;
    const { branchIds } = user;

    // Check if the user is a coordinator and belongs to the specified branch
    if (branchIds.includes(dto.branchId)) {
      // Leave the specified branch room
      const roomName = `branch_${dto.branchId}`;
      client.leave(roomName);

      return {
        event: 'leaveBranch',
        data: {
          message: `Successfully left branch ${dto.branchId}`,
        },
      };
    }
    throw new BaseWsException(Errors.AUTH.FORBIDDEN);
  }

  @SubscribeMessage('moveVisit')
  async handleMoveVisit(@ConnectedSocket() client: SocketWithUser, @MessageBody() dto: MoveVisitDto) {
    const { user } = client;
    if (!user) {
      throw new BaseWsException(Errors.AUTH.INVALID_TOKEN);
    }

    const { oldVisitMovement, newVisitMovement } = await this.socketConnectionService.moveVisit({
      platformId: user.platformId,
      name: user.name,
    }, dto);

    // Notify queue/branch updates to all clients in the queue/branch
    if (Number(oldVisitMovement.queue.branchId) !== Number(newVisitMovement.queue.branchId)) {
      this.updateBranch('deleteVisit', oldVisitMovement.queue.branchId, newVisitMovement);
      this.updateBranch('newVisit', newVisitMovement.queue.branchId, newVisitMovement);
    } else {
      this.updateBranch('moveVisit', newVisitMovement.queue.branchId, newVisitMovement);
    }
    this.updateQueue('leaveQueue', oldVisitMovement.queueId, newVisitMovement);
    this.updateQueue('joinQueue', dto.toQueueId, newVisitMovement);

    return newVisitMovement;
  }

  private updateBranch(event: BranchEventType, branchId: number, data: any) {
    this.server.to(`branch_${branchId}`).emit(event, {
      message: 'Success',
      data,
    });
  }

  private updateQueue(event: QueueEventType, queueId: number, data: any) {
    // Emit an event to all clients in the specific queue to update their data
    this.server.to(`queue_${queueId}`).emit(event, {
      message: 'Success',
      data,
    });
  }
}
