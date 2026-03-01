import { VisitType } from '@prisma/client';

type UpsertVisitEventPayload = {
  visitId: number;
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  doctorId?: number;
  doctorName?: string;
  visitCount?: number;
  cashierId?: number;
  cashierName?: string;
  branchId?: number;
  branchName?: string;
  visitType?: VisitType;
  prescriptionItems?: string[];
  clinicalProgresses?: string[];
  clinicalStages?: string[];
  nurses?: {
    id: number;
    name: string;
  }[]; //
  staffAssignments?: {
    id: number;
    name: string;
  }[];
  createdAt?: Date | string;
};

export type VisitEventPayload = {
  action: 'CREATE' | 'UPDATE';
  data: UpsertVisitEventPayload;
};
