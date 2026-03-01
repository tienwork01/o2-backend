import { SKIP_REQUEST_LOG_KEY } from '@n-decorators/skip-request-log.decorator';
import { RequestLogService } from '@n-modules/event-tracker-service/request-log/request-log.service';
import {
  NestInterceptor, Injectable, ExecutionContext, CallHandler,
} from '@nestjs/common';
// import moment from 'moment-timezone';
// import { Observable } from 'rxjs';
// import { catchError } from 'rxjs/operators';
// import { v4 as uuidv4 } from 'uuid';

// import { COMMON_CONSTANT } from '@n-constants';
// import { LoggingModel } from '@n-models';
// import { RequestLogService } from '@n-modules/event-tracker-service/request-log/request-log.service';
// import { logger } from '@n-utils';
import { Reflector } from '@nestjs/core';

import { Observable } from 'rxjs';
import { ClsService } from 'nestjs-cls';

@Injectable()
export class RequestInterceptor implements NestInterceptor {
  // private readonly logger = logger({
  //   infoFile: 'request-info.log',
  //   errorFile: 'request-error.log',
  // });

  constructor(
    private readonly requestLogService: RequestLogService,
    private readonly reflector: Reflector,
    private readonly cls: ClsService,
  ) { }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const skipLog = this.reflector.getAllAndOverride<boolean>(SKIP_REQUEST_LOG_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skipLog) {
      return next.handle();
    }

    this.requestLogHandler(context);
    return next.handle();
  }

  requestLogHandler(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const {
      method, url, ip, body, query, params, user,
    } = request;

    // Push user into CLS for downstream consumers (e.g., FeatureFlagsService)
    if (user) {
      this.cls.set('user.id', user.id);
      this.cls.set('user.branchIds', user.branchIds);
      this.cls.set('user.titleIds', user.titleIds);
      this.cls.set('user.platformId', user.platformId);
    }

    // // Hạn chế kích thước body/query/params
    // const limitSize = (obj, maxSize = 10000) => {
    //   if (!obj) return null;
    //   const str = typeof obj === 'object' ? JSON.stringify(obj) : String(obj);
    //   return str.length > maxSize ? `[Truncated - Size: ${str.length} chars]` : obj;
    // };

    // const requestBody = limitSize(request.body);
    // const requestQuery = limitSize(request.query);
    // const requestParams = limitSize(request.params);

    // // Log cơ bản, tiết kiệm memory
    // this.logger.info({
    //   timestamp: moment().format(COMMON_CONSTANT.LOG_TIMESTAMP_FORMAT),
    //   id: requestId,
    //   request: {
    //     type: 'http',
    //     method,
    //     path: url,
    //     ip,
    //     userAgent: request.get('user-agent'),
    //   }
    // });

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && user) {
      this.requestLogService.createRequestLog({
        ip,
        method,
        path: url,
        body,
        query,
        params,
        platformId: user.platformId,
        userId: user.id,
        userName: user.name,
      }).catch((err) => {
        // eslint-disable-next-line no-console
        console.log(err);
      });
    }
    return {
      method, ip, body, query, params, user,
    };
  }
}
