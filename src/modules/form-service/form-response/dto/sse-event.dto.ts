export enum PharmacistFormUpdateSseEventType {
  PHARMACIST_FORM_UPDATED = 'PHARMACIST_FORM_UPDATED',
}

export type PharmacistFormUpdateSseEventPayload = {
  type: PharmacistFormUpdateSseEventType;
  platformId: number;
  visitId: number;
  referenceCode: string;
  timestamp?: Date;
};

