import { CategoryType } from '@prisma/client';

export type UpsertCateEventPayload = {
  id: number
  platformId: number
  name: string;
  description?: string;
  address?: string;
  color?: string;
  metadata?: object;
  isActive: boolean;
  categoryType: CategoryType;
  isDefault: boolean;
};
