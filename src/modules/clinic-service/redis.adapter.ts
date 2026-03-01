import { INestApplicationContext, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IoAdapter } from '@nestjs/platform-socket.io';
import Redis, { RedisOptions } from 'ioredis';
import { ServerOptions, Socket } from 'socket.io';
import { createAdapter } from 'socket.io-redis';
import { Errors } from '../../constants';
import { GetMobileCustomerDto, GetUserDto } from '../../dtos';
import { BaseWsException } from '../../filter-exceptions';

export class RedisAdapter extends IoAdapter {
  private redisAdapter: ReturnType<typeof createAdapter>;

  private readonly logger = new Logger('RedisAdapter');

  constructor(
    private app: INestApplicationContext,
  ) {
    super(app);
  }

  async connectToRedis(): Promise<void> {
    const redisHost = process.env.REDIS_HOST || 'localhost';
    const redisPort = parseInt(process.env.REDIS_PORT, 10) || 6379;
    const options: RedisOptions = {
      retryStrategy: (times) =>
        // reconnect after
        Math.min(times * 50, 2000)
      ,
    };

    const redisConnectionString = `redis://${redisHost}:${redisPort}`;
    const pubClient = new Redis(redisConnectionString, options);
    const subClient = new Redis(redisConnectionString, options);

    this.redisAdapter = createAdapter({ pubClient, subClient });
  }

  createIOServer(port: number, options?: ServerOptions): any {
    const cors = {
      origin: [
        'http://localhost:5173',
        'https://staging.o2skin.asia',
      ],
    };

    this.logger.log('Configuring SocketIO server with custom CORS options', {
      cors,
    });

    const optionsWithCORS: ServerOptions = {
      ...options,
      cors,
    };

    const server = super.createIOServer(port, optionsWithCORS);
    server.adapter(this.redisAdapter);

    const jwtService = this.app.get(JwtService);
    server.of('/customer').use(createCustomerTokenMiddleware(jwtService));
    server.of('/').use(createTokenMiddleware(jwtService));

    return server;
  }
}

type SocketWithAuth = Socket & {
  user: GetUserDto;
};

type SocketWithMobileCustomer = Socket & {
  customer: GetMobileCustomerDto;
};

const createTokenMiddleware =
  (jwtService: JwtService) =>
    (socket: SocketWithAuth, next) => {
      // for Postman testing support, fallback to token header
      const token =
        socket.handshake.auth.token || socket.handshake.headers.Authorization;

      try {
        const payload = jwtService.verify(token, {
          secret: process.env.ACCESS_TOKEN_SECRET,
        });
        socket.user = payload;
        next();
      } catch {
        next(new BaseWsException(Errors.AUTH.FORBIDDEN));
      }
    };

const createCustomerTokenMiddleware =
  (jwtService: JwtService) =>
    (socket: SocketWithMobileCustomer, next) => {
      // for Postman testing support, fallback to token header
      const token =
        socket.handshake.auth.token || socket.handshake.headers.Authorization;

      try {
        const payload = jwtService.verify(token, {
          secret: process.env.MOBILE_ACCESS_TOKEN_SECRET,
        });
        socket.customer = payload;
        next();
      } catch {
        next(new BaseWsException(Errors.AUTH.FORBIDDEN));
      }
    };
