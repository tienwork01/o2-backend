import { CanActivate, ExecutionContext, Injectable, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Errors, SERVER_TYPE } from '../constants';
import { BaseException } from '../filter-exceptions';

@Injectable()
export class ServerRoleGuard implements CanActivate {
  private readonly logger = new Logger(ServerRoleGuard.name);

  constructor(
    private reflector: Reflector,
    private configService: ConfigService,
  ) { }

  canActivate(context: ExecutionContext): boolean {
    const allowedServers = this.reflector.getAllAndOverride<string[]>('serverRoles', [
      context.getHandler(),
      context.getClass(),
    ]);

    const serverType = this.configService.get<string>('serverType') ?? SERVER_TYPE.WEB_APP;


    if (!allowedServers || allowedServers.length === 0) {
      // Không có @ServerRoles -> chỉ cho phép nếu là server main
      if (serverType !== SERVER_TYPE.WEB_APP) {
        const req = context.switchToHttp().getRequest();
        this.logger.warn(
          `[BLOCKED] ${req.method} ${req.url} - Server "${serverType}" is not allowed to access this route`,
        );
        throw new BaseException(Errors.SERVER_TYPE);
      }
      return true;
    }

    if (!allowedServers.includes(serverType)) {
      const req = context.switchToHttp().getRequest();
      this.logger.warn(
        `[BLOCKED] ${req.method} ${req.url} - Server "${serverType}" is not in allowed list: [${allowedServers.join(', ')}]`,
      );
      throw new BaseException(Errors.SERVER_TYPE);
    }

    return true;
  }
}
