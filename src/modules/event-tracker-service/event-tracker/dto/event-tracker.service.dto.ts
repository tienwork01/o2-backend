export namespace Service {
  export type ProblemEventStatus = 'RESOLVED' | 'UNRESOLVED';

  export type ProblemEventObjectType = 'PRODUCT' | 'ORDER';

  export type EventType = 'UNKNOWN_EXCEPTION';

  export type ReceiveProblemParams = {
    eventObjectKey: string;
    eventObjectType?: ProblemEventObjectType;
    eventType?: string;
    message: string;
    fromService: string;
    platformId?: number;
    traceId?: string;
    userId?: number;
    userName?: string;
  };

  export type ReceiveProblemResult = ProblemEvent;

  export type GetProblemsParams = {
    platformId: number;
    status?: ProblemEventStatus;
  };

  export type GetProblemsResult = {
    page: number;
    pageSize: number;
    total: number;
    items: ProblemEvent[];
  };

  export type UpdateProblemParams = {
    id: number;
    platformId: number;
    status?: ProblemEventStatus;
  };

  export type UpdateProblemResult = ProblemEvent;

  export type ProblemEvent = {
    id: number;
    eventObjectKey: string;
    eventObjectType: string;
    message: string;
    fromService: string;
    platformId: number;
    traceId?: string;
    status: ProblemEventStatus;
    userId?: number;
    userName?: string;
    createdAt: Date;
    updatedAt: Date;
  };
}
