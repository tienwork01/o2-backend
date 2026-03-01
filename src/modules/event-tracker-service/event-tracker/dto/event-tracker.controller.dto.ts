import {
  IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString,
} from 'class-validator';

export namespace Controller {
  export const ProblemEventStatus = {
    RESOLVED: 'RESOLVED',
    UNRESOLVED: 'UNRESOLVED',
  };

  export type ProblemEventStatus = 'RESOLVED' | 'UNRESOLVED';

  export const ProblemEventObjectType = {
    PRODUCT: 'PRODUCT',
    ORDER: 'ORDER',
  };

  export type ProblemEventObjectType = 'PRODUCT' | 'ORDER';

  export const ProblemEventType = {
    UNKNOWN_EXCEPTION: 'UNKNOWN_EXCEPTION',
  };

  export type ProblemEventType = 'UNKNOWN_EXCEPTION';

  export class ReceiveProblemRequest {
    @IsString()
    @IsNotEmpty()
      eventObjectKey: string;

    @IsOptional()
    @IsEnum(ProblemEventObjectType)
      eventObjectType?: ProblemEventObjectType;

    @IsOptional()
    @IsEnum(ProblemEventType)
      eventType?: ProblemEventType;

    @IsString()
    @IsNotEmpty()
      message: string;

    @IsString()
    @IsNotEmpty()
      fromService: string;

    @IsString()
      traceId?: string;
  }

  export type ReceiveProblemResponse = {
    ok: boolean;
  };

  export class GetProblemsRequest {
    @IsString()
    @IsEnum(ProblemEventStatus)
      status?: ProblemEventStatus;

    @IsNumber()
      page?: number;

    @IsNumber()
      pageSize?: number;
  }

  export type GetProblemsResponse = {
    page: number;
    pageSize: number;
    total: number;
    items: ProblemEvent[];
  };

  export class UpdateProblemRequest {
    @IsNumber()
    @IsNotEmpty()
      id: number;

    @IsEnum(ProblemEventStatus)
    @IsNotEmpty()
      status: ProblemEventStatus;
  }

  export type UpdateProblemResponse = {
    ok: boolean;
  };

  export type ProblemEvent = {
    eventId: number;
    eventObjectKey: string;
    eventObjectType: string;
    eventType?: ProblemEventType;
    message: string;
    fromService: string;
    platformId: number;
    traceId?: string;
    userId?: number;
    userName?: string;
    status: ProblemEventStatus;
    createdAt: Date;
    updatedAt: Date;
  };

}
