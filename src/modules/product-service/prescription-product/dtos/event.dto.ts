export type UpsertPrescriptionProductEventPayload = {
  platformId: number;
  productId: number;
};

export type UpdateStatusPrescriptionProductEventPayload = {
  productId: number;
  isActive: boolean;
};
