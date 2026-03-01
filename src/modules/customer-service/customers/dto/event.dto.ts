export type CustomerDataChangeEventType = 'CREATE' | 'UPDATE';

export type CustomerDataChangeEvent = {
  type: CustomerDataChangeEventType;
  eventTimestamp: Date;
  data: CustomerDataChangeEventData;
};

export type CustomerDataChangeEventData = {
  id: number;
  name: string;
  phone: string;
  groupId: number;
  avatarUrl?: string;
  email?: string;
  studentDueDate?: Date;
  identificationNumber?: string;
  sex?: string;
  birth?: Date;
  province?: string;
  district?: string;
  ward?: string;
  address?: string;
  isActive?: boolean;
  healthId?: string;
};
