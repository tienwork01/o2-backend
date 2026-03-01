import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { Request, Response } from 'express';
import moment from 'moment-timezone';
import { v4 as uuidv4 } from 'uuid';

import { COMMON_CONSTANT, Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { LoggingModel } from '@n-models';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { logger, transformObject } from '@n-utils';
import { Prisma } from '@prisma/client';
import { Socket } from 'socket.io';

export type Exceptions = BaseException | BaseWsException | HttpException;

export interface BaseErrorFormat {
  message: string;
  statusCode: number;
  errorCode: string;
}

export class BaseException extends HttpException {
  constructor(response: BaseErrorFormat, cause?: any) {
    super(response, response.statusCode || HttpStatus.INTERNAL_SERVER_ERROR);
    this.stack = cause;
  }
}

export class BaseWsException extends WsException {
  private readonly errorCode: string;

  constructor(response: BaseErrorFormat, cause?: any) {
    super(response);
    this.errorCode = response.errorCode;
    if (cause) {
      this.stack = cause;
    }
  }

  getErrorCode(): string {
    return this.errorCode;
  }
}

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  private readonly loggerTerminal = new Logger('😟😕 AllExceptionFilter');

  private readonly logger = logger({
    infoFile: 'access-info.log',
    errorFile: 'access-error.log',
  });

  private readonly stacktraceEnabled: boolean;

  constructor(private readonly etsService: EventTrackerService) {
    this.stacktraceEnabled = Boolean(process.env.STACKTRACE_ENABLE);
  }

  catch(exception: Exceptions, host: ArgumentsHost) {
    console.log('exception: ', exception);
    const contextType = host.getType();
    const errorDetails = this.getErrorDetails(exception, contextType);

    const errorLog = this.createErrorLog(errorDetails, contextType, host);
    this.logError(errorLog);

    return this.handleException(errorDetails, contextType, host);
  }

  private getErrorDetails(exception: unknown, contextType: string): BaseErrorFormat {
    let errorDetails: BaseErrorFormat;
    if (exception instanceof Prisma.PrismaClientKnownRequestError || exception instanceof Prisma.PrismaClientInitializationError) {
      errorDetails = this.handlePrismaError(exception);
    } else if (exception instanceof InternalServerErrorException || exception instanceof BadRequestException) {
      errorDetails = this.handleInternalOrBadRequestException(exception, contextType);
    } else if (exception instanceof HttpException || exception instanceof WsException || exception instanceof BaseException || exception instanceof BaseWsException) {
      errorDetails = this.handleHttpOrWsException(exception as Exceptions);
    } else {
      errorDetails = this.handleUnknownException(exception as Exceptions);
    }

    return errorDetails;
  }

  private handlePrismaError(exception: Prisma.PrismaClientKnownRequestError | Prisma.PrismaClientInitializationError): BaseErrorFormat {
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return new BaseException(Errors.PRISMA_ERROR).getResponse() as BaseErrorFormat;
    }
    return new BaseException(Errors.DATABASE_CONNECTION_ERROR).getResponse() as BaseErrorFormat;
  }

  private handleInternalOrBadRequestException(exception: InternalServerErrorException | BadRequestException, contextType: string): BaseErrorFormat {
    if (contextType === 'http') {
      return new BaseException(Errors.DEFAULT, exception.stack).getResponse() as BaseErrorFormat;
    }
    return new BaseWsException(Errors.DEFAULT, exception.stack).getError() as BaseErrorFormat;
  }

  private handleHttpOrWsException(exception: Exceptions): BaseErrorFormat {
    if (exception instanceof BaseException) {
      return exception.getResponse() as BaseErrorFormat;
    }
    if (exception instanceof BaseWsException) {
      return exception.getError() as BaseErrorFormat;
    }

    return Errors.DEFAULT;
  }

  private handleUnknownException(exception: Exceptions): BaseErrorFormat {
    return {
      message: exception instanceof Error ? exception.message : 'Internal server error',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: Errors.DEFAULT.errorCode,
    };
  }

  private createErrorLog(errorDetails: BaseErrorFormat, contextType: string, host: ArgumentsHost): LoggingModel {
    const requestDetails = this.getRequestDetails(contextType, host);

    return {
      timestamp: moment().format(COMMON_CONSTANT.LOG_TIMESTAMP_FORMAT),
      id: uuidv4(),
      request: requestDetails,
      response: {
        body: this.stacktraceEnabled
          ? {
            ...errorDetails,
            stacktrace: errorDetails instanceof Object ? { ...errorDetails } : { message: errorDetails },
          }
          : errorDetails,
      },
    };
  }

  private getRequestDetails(contextType: string, host: ArgumentsHost): any {
    if (contextType === 'http') {
      const httpCtx = host.switchToHttp();
      const request = httpCtx.getRequest<Request>();
      const rawReqBody = request.body;
      const requestBody = transformObject(rawReqBody, 'request');

      return {
        type: 'http',
        method: request.method,
        path: request.path,
        ip: request.ip,
        userAgent: request.get('user-agent'),
        body: requestBody,
        params: request.params,
      };
    }
    const wsCtx = host.switchToWs();
    const client = wsCtx.getClient<Socket>();
    const data = wsCtx.getData();

    return {
      type: 'ws',
      clientId: client.id,
      data,
    };
  }

  private logError(errorLog: LoggingModel) {
    this.logger.error(JSON.stringify(errorLog));
    this.loggerTerminal.error(JSON.stringify(errorLog));
  }

  private handleException(errorDetails: BaseErrorFormat, contextType: string, host: ArgumentsHost) {
    if (contextType === 'http') {
      const httpCtx = host.switchToHttp();
      const response = httpCtx.getResponse<Response>();
      response.status(errorDetails.statusCode || HttpStatus.BAD_REQUEST).json(errorDetails);
    } else if (contextType === 'ws') {
      const wsCtx = host.switchToWs();
      const client = wsCtx.getClient<Socket>();
      client.emit('exception', errorDetails);
    }

    this.trackError(host, errorDetails);
  }

  private async trackError(host: ArgumentsHost, errorDetails: BaseErrorFormat) {
    if (host.getType() !== 'http') {
      return;
    }

    const httpCtx = host.switchToHttp();
    const httpRequest = httpCtx.getRequest<Request>();

    // Send problem event to Event Tracker Service, not blocking the main flow
    const messageObj: any = {
      ip: httpRequest.ip,
      method: httpRequest.method,
      errorCode: errorDetails.errorCode,
      errorMessage: errorDetails.message,
    };

    if (httpRequest.params && Object.keys(httpRequest.params).length) {
      messageObj.params = httpRequest.params;
    }

    if (httpRequest.query && Object.keys(httpRequest.query).length) {
      messageObj.query = httpRequest.query;
    }

    if (httpRequest.body) {
      messageObj.body = httpRequest.body;
    }

    if (httpRequest.ip) {
      messageObj.ip = httpRequest.ip;
    }

    // X-Forwarded-For
    if (httpRequest.headers['x-forwarded-for']) {
      messageObj['x-forwarded-for'] = httpRequest.headers['x-forwarded-for'];
    }

    this.etsService.receiveProblemEvent({
      eventObjectKey: Object.values(httpRequest.params).join('_'), // TODO: change to actual eventObjectKey (order_id, transaction_id, ...)
      eventType: errorDetails.statusCode === HttpStatus.INTERNAL_SERVER_ERROR ? 'UNKNOWN_EXCEPTION' : undefined,
      message: JSON.stringify(messageObj, undefined, 2),
      fromService: httpRequest.url,
      userId: (httpRequest.user as GetUserDto)?.id,
      userName: (httpRequest.user as GetUserDto)?.name,
      platformId: (httpRequest.user as GetUserDto)?.platformId,
    }).catch((err) => {
      this.loggerTerminal.error(err);
      this.logger.error(err);
    });
  }
}
