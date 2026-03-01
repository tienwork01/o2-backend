export const ValidateConst = {
  REQUEST_QUANTITY: {
    min: 1,
  },
  QUANTITY: {
    min: 0,
  },
  VALUE: {
    min: 1,
  },
  AMOUNT: {
    min: 0,
  },
  TRANSACTION_VALUE: {
    MIN: 0,
  },
  DATE: {
    minLength: 10,
    maxLength: 10,
  },
  OBJECT_ID: {
    min: 1,
  },
  COMMISSION_RATE: {
    min: 0,
    max: 100,
  },
  POINT_ACCUMULATION_RATE: {
    min: 0,
    max: 100,
  },
  DISCOUNT_RATE: {
    min: 0,
    max: 100,
  },
  OLD_CODE: {
    minLength: 1,
  },
  CODE: {
    minLength: 5,
    maxLength: 32,
  },
  DESCRIPTION: {
    maxLength: 255,
  },
  ARRAY: {
    minLength: 1,
    maxLength: 100,
  },
  RATING: {
    min: 0,
    max: 5,
  },
  VAT_RATE: {
    min: 0,
    max: 100,
  },
  DAYS_OVERDUE: {
    min: 1,
    max: 365,
  },
  INDEX: 0,
};

export const DEFAULT_OTP = 1210;
