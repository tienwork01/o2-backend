import { HttpStatus } from '@nestjs/common';

/**
 * Module: Errors
 * Description: Centralized error messages and status codes for the application.
 * Example: This module contains predefined error messages and corresponding HTTP status codes
 * that can be used throughout the application to handle different error scenarios.
 *
 * Example Config Constants:
 * - To handle a duplicate user name error in the User module:
 *   Errors.USER.DUPLICATE_USERNAME
 *   - Message: 'The provided username is already in use.'
 *   - StatusCode: HttpStatus.CONFLICT
 * - To handle a common error in the application
 *   Errors.COMMON_ERROR
 *   - Message: 'Common error in the application'
 *   - StatusCode: HttpStatus.INTERNAL_SERVER_ERROR
 *
 * Example Usage:
 * - Import the Errors module: import { Errors } from '@n-constants';
 * - Access a specific error type: Errors.AUTH.FORBIDDEN
 * - Use it in a service or controller:
 *   throw new BaseException(Errors.AUTH.FORBIDDEN);
 */

export const Errors = {
  // General Errors
  TOO_MANY_REQUESTS: {
    message: 'Too many requests. <Ref: CO01>',
    statusCode: HttpStatus.TOO_MANY_REQUESTS,
    errorCode: 'CO01',
  },
  DEFAULT: {
    message: 'An error occurred. Please try again later. <Ref: CO02>',
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'CO02',
  },
  INVALID_INPUT: {
    message: 'Invalid input. Please check your input data. <Ref: CO03>',
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: 'CO03',
  },
  RESOURCE_NOT_FOUND: {
    message: 'The requested resource was not found. <Ref: CO04>',
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: 'CO04',
  },
  UPLOAD_FILE_FAILED: {
    message: 'There was an error with the uploading of the file. Please try again later. <Ref: CO05>',
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'CO05',
  },
  VALIDATION_ERROR: {
    message: 'Validation failed. Please check your input data. <Ref: CO06>',
    statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    errorCode: 'CO06',
  },
  DATABASE_CONNECTION_ERROR: {
    message: 'Database connection error. Please try again later. <Ref: CO07>',
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    errorCode: 'CO07',
  },
  PRISMA_ERROR: {
    message: 'Prisma error. Please try again later. <Ref: CO08>',
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'CO08',
  },
  SERVER_TYPE: {
    message: 'Server is not allowed to access this route. <Ref: CO09>',
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'CO09',
  },
  FEATURE_FLAGS: {
    NOT_AVAILABLE_FOR_USER: (featureKey: string) => ({
      message: `Feature ${featureKey} is not available for this user. <Ref: FF01>`,
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'FF01',
    }),
  },
  AUTH: {
    ROLE_NOT_PERMIT: {
      message: 'This user role is not permitted in our system! <Ref: AU01>',
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'AU01',
    },
    FORBIDDEN: {
      message: 'Authentication error. Please try again. <Ref: AU02>',
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'AU02',
    },
    PHONE_EXISTED: {
      message: 'This phone number already exists. <Ref: AU03>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'AU03',
    },
    EXPIRED_TOKEN: {
      message: 'Token has expired. <Ref: AU04>',
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'AU04',
    },
    INVALID_TOKEN: {
      message: 'Invalid token in request. <Ref: AU05>',
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'AU05',
    },
    INVALID_REFRESH_TOKEN: {
      message: 'Invalid refresh token in request. <Ref: AU06>',
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'AU06',
    },
    WRONG_CREDENTIALS: {
      message: 'Incorrect username or password. <Ref: AU07>',
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'AU07',
    },
    USER_NOT_FOUND: {
      message: 'User not found. <Ref: AU08>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'AU08',
    },
    PASSWORD_NOT_MATCH: {
      message: 'Password not match. <Ref: AU09>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'AU09',
    },
  },
  USER: {
    USER_NOT_FOUND: {
      message: 'User not found. <Ref: AU11>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'AU11',
    },
    CODE_EXISTED: {
      message: 'The employee code already exists in the system. <Ref: AU12>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'AU12',
    },
  },
  ROLE: {
    INVALID_ROLE: {
      message: 'One or more of the provided role IDs are invalid. <Ref: AU31>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'AU31',
    },
    ROLE_NOT_FOUND: {
      message: 'Role not found. <Ref: AU21>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'AU32',
    },
    ROLE_NAME_EXISTS: {
      message: 'The provided role name already exists. <Ref: AU33>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'AU33',
    },
  },
  CATEGORY: {
    INVALID_CATEGORY: {
      message: 'The provided category ID is invalid or does not exist. <Ref: CA02>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CA02',
    },
    CATEGORY_NOT_FOUND: {
      message: 'Category not found. <Ref: CA01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CA01',
    },
    NAME_EXIST: {
      message: 'The provided category name already exists. <Ref: CA03>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CA03',
    },
  },
  PERMISSION: {
    PERMISSION_NOT_FOUND: {
      message: 'Permission not found. <Ref: AU51>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'AU51',
    },
    PERMISSION_NAME_EXISTS: {
      message: 'The provided permission name already exists. <Ref: AU52>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'AU52',
    },
  },
  OTP: {
    OTP_NOT_MATCH: {
      message: 'Invalid OTP. Please try again. <Ref: AU21>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'AU21',
    },
    OTP_IS_EXPIRED: {
      message: 'The OTP you have entered has expired. Please generate a new OTP and try again. <Ref: AU22>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'AU22',
    },
    OTP_EXCEEDED_ATTEMPT: {
      message:
        'You have reached maximum number of attempts. Please request for new OTP and try again. <Ref: AU23>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'AU23',
    },
    OTP_EXCEEDED_REQUEST_LIMIT: {
      message: 'You have exceeded the maximum daily OTP request. <Ref: AU24>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'AU24',
    },
    ERROR_SENDING_OTP: {
      message: 'Error sending OTP. <Ref: AU25>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'AU25',
    },
    RATE_LIMIT_EXCEEDED: {
      message: 'You have reached the rate limit for OTP requests. Please wait before requesting another OTP. <Ref: AU26>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'AU26',
    },
  },
  SIGNATURE: {
    NO_ACTIVE_SIGNATURE_FOUND: {
      message: 'No active signature found. <Ref: AU27>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'AU27',
    },
    NO_PRIVATE_KEY_FOUND: {
      message: 'No private key found in PFX. <Ref: AU28>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'AU28',
    },
    FAILED_TO_SIGN_DATA: {
      message: 'Failed to sign data. <Ref: AU29>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'AU29',
    },
    SIGNATURE_NOT_FOUND: {
      message: 'Signature not found. <Ref: AU30>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'AU30',
    },
    NO_CERT_ENCRYPTION_SECRET: {
      message: 'No cert encryption secret provided. <Ref: AU31>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'AU31',
    },
  },
  CUSTOMER: {
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: CU01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CU01',
    },
    PHONE_EXISTED: {
      message: 'This phone number already exists. <Ref: CU02>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CU02',
    },
    UPDATE_CUSTOMER_POINT_FAILED: {
      message: 'Update customer point failed. <Ref: CU03>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CU03',
    },
    EMAIL_EXISTED: {
      message: 'This email already exists. <Ref: CU04>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CU04',
    },
    OPTION_NOT_FOUND: (type: string) => ({
      message: `${type} not found. <Ref: CU05>`,
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CU05',
    }),
    STAFF_NOT_FOUND: {
      message: 'Staff not found. <Ref: CU06>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CU06',
    },
    CUSTOMER_EXISTED: {
      message: 'This customer id already exists. <Ref: CU07>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CU07',
    },
    CUSTOMER_OLD_ID_EXISTED: {
      message: 'This customer old id already exists. <Ref: CU08>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CU08',
    },
    STAFF_TITLE_NOT_FOUND: {
      message: 'Staff title not found. <Ref: CU09>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CU09',
    },
    INVALID_APPOINTMENT_DELIVERY_METHOD: {
      message: 'Invalid appointment delivery method. <Ref: CU44>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CU44',
    },
    UPDATE_CUSTOMER_APPOINTMENT_DELIVERY_METHOD_FAILED: {
      message: 'Update customer appointment delivery method failed. <Ref: CU45>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CU45',
    },
    CUSTOMER_FOLLOW_NOT_FOUND: {
      message: 'You have not followed this customer yet. <Ref: CU46>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CU46',
    },
    CUSTOMER_FOLLOW_ALREADY_EXIST: {
      message: 'You have already followed this customer. <Ref: CU47>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CU47',
    },
  },
  CUSTOMER_MOBILE: {
    INVALID_REFRESH_TOKEN: {
      message: 'Invalid refresh token. <Ref: CUM01>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM01',
    },
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: CUM02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CUM02',
    },
    INVALID_OTP: {
      message: 'Invalid OTP. <Ref: CUM03>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM03',
    },
    DERMATOLOGY_VIDEO_NOT_FOUND: {
      message: 'Dermatology video not found. <Ref: CUM04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CUM04',
    },
    CUSTOMER_ALREADY_EXISTS: {
      message: 'Customer already exists. <Ref: CUM05>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM05',
    },
    OTP_DELIVERY_METHOD_REQUIRED: {
      message: 'OTP delivery method is required. <Ref: CUM06>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM06',
    },
    EMAIL_REQUIRED_WHEN_OTP_DELIVERY_METHOD_IS_EMAIL: {
      message: 'Email is required when OTP delivery method is email. <Ref: CUM07>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM07',
    },
    RATE_LIMIT_EXCEEDED: {
      message: 'You have reached the rate limit for OTP requests. Please wait before requesting another OTP. <Ref: CUM08>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM08',
    },
    ERROR_SENDING_OTP: {
      message: 'Error sending OTP. <Ref: CUM09>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CUM09',
    },
    OTP_DELIVERY_METHOD_REQUIRED_TO_SIGN_IN: {
      message: 'OTP delivery method is required to sign in. <Ref: CUM06>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM10',
    },
    DELIVERY_METHOD_NOT_SUPPORTED: {
      message: 'Delivery method not supported. <Ref: CUM10>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM11',
    },
    OTP_DAILY_LIMIT_EXCEEDED: {
      message: 'Số lần gửi mã OTP đã vượt quá số lượng tối đa trong ngày. Vui lòng thử lại sau. <Ref: CUM12>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUM12',
    },
  },
  MOBILE_USERS: {
    INVALID_TITLE_NAME: {
      message: 'Invalid title name. <Ref: CU11>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CU11',
    },
    GET_LIST_VISITS_BY_CUSTOMER_ID_FAILED: {
      message: 'Get list visits by customer id failed. <Ref: CU12>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CU12',
    },
  },
  MOBILE_SCHEDULE: {
    INVALID_DATE_AFTER_14_DAYS: {
      message: 'Date must be after 14 days from now. <Ref: MS01>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MS01',
    },
    CANCEL_APPOINTMENT_FAILED: {
      message: 'Cancel appointment failed. <Ref: MS02>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'MS02',
    },
    APPOINTMENT_NOT_FOUND: {
      message: 'Appointment not found. <Ref: MS03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'MS03',
    },
    APPOINTMENT_ALREADY_CANCELED: {
      message: 'Appointment already canceled. <Ref: MS04>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MS04',
    },
    ARRIVED_APPOINTMENT_CANNOT_CANCEL: {
      message: 'Arrived appointment cannot cancel. <Ref: MS05>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MS05',
    },
    APPOINTMENT_STATUS_NOT_FOUND: {
      message: 'Appointment status not found. <Ref: MS06>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'MS06',
    },
    LATE_APPOINTMENT_CANNOT_UPDATE: {
      message: 'Late appointment cannot update. <Ref: MS07>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MS07',
    },
  },
  MOBILE_CLINIC: {
    GET_PRESCRIPTION_GRPC_FAILED: {
      message: 'Get prescription grpc failed. <Ref: CU19>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CU19',
    },
  },
  GROUP: {
    GROUP_NOT_FOUND: {
      message: 'Group not found. <Ref: CU11>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CU11',
    },
    EXIST_GROUP: {
      message: 'Group is already exist, can not create another Group. <Ref: CU12>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CU12',
    },
  },
  TIER: {
    TIER_NOT_FOUND: {
      message: 'Tier not found. <Ref: CU21>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CU21',
    },
    EXIST_TIER: {
      message: 'Tier is already exist, can not create another Tier. <Ref: CU22>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CU21',
    },
    INVALID_TRANSACTION_RANGE: {
      message: 'Minimum transaction value must be less than maximum transaction value. <Ref: CU23>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CU23',
    },
    INVALID_DATE_RANGE: {
      message: 'Start date must be before end date. <Ref: CU24>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CU24',
    },
    OVERLAPPING_TIER: {
      message: 'The time period overlaps with an existing tier\'s applicability period. <Ref: CU25>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CU25',
    },
  },
  LOYALTY_POINT_TRANSACTION: {
    CREATE_LOYALTY_POINT_TRANSACTION_FAILED: {
      message: 'Create loyalty point transaction failed. <Ref: CU41>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CU41',
    },
    DELETE_LOYALTY_POINT_TRANSACTION_FAILED: {
      message: 'Delete loyalty point transaction failed. <Ref: CU42>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CU42',
    },
  },
  WORK_SHIFT: {
    WORK_SHIFT_NOT_FOUND: {
      message: 'Work shift not found. <Ref: SW11>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SW11',
    },
    EXIST_WORK_SHIFT: {
      message: 'Work shift is already exist, can not create another work shift. <Ref: SW12>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW12',
    },
    OVERLAP_TIME: {
      message: 'This work shift coincides with the previously set time frame. <Ref: SW13>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW13',
    },
    INVALID_WORK_SHIFT: {
      message: 'Invalid work shift time. Start time must be before end time. <Ref: SW14>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW14',
    },
  },
  WORK_SCHEDULE: {
    WORK_SCHEDULE_NOT_FOUND: {
      message: 'Work schedule not found. <Ref: SW01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SW01',
    },
    WORK_SCHEDULE_EXISTED: {
      message: 'Work schedule is already existed in other branch. <Ref: SW02>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW02',
    },
    STAFF_TITLE_NOT_FOUND: {
      message: 'Staff title not found. <Ref: SW03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SW03',
    },
    INVALID_TIME_FORMAT: {
      message: 'Invalid time format for startTime or endTime. Expected HH:mm or HH:mm:ss, <Ref: SW04>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW04',
    },
  },
  SLOT_SETTING: {
    SHIFT_NOT_FOUND: {
      message: 'Shift not found. <Ref: SS01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SS01',
    },
    PRODUCT_SERVICE_SETTING_NOT_FOUND: {
      message: 'Product service setting not found. <Ref: SS02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SS02',
    },
    BRANCH_NOT_FOUND: {
      message: 'Branch not found. <Ref: SS03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SS03',
    },
  },
  APPOINTMENT: {
    APPOINTMENT_NOT_FOUND: {
      message: 'Appointment not found. <Ref: SW30>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SW30',
    },
    APPOINTMENT_EXISTED: {
      message: 'Appointment is already existed. <Ref: SW31>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW31',
    },
    PARTICIPANT_NOT_AVAILABLE: {
      message: 'One or more participants are not available at the selected time. <Ref: SW32>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW32',
    },
    PARTICIPANT_MAX_APPOINTMENT_EXCEEDED: {
      message: 'The maximum number of appointments for this participant has been reached. <Ref: SW39>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW39',
    },
    APPOINTMENT_SETTING_NOT_FOUND: {
      message: 'Appointment setting not found. <Ref: SW33>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SW33',
    },
    APPOINTMENT_SETTING_EXISTED: {
      message: 'Appointment setting is already existed. <Ref: SW34>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW34',
    },
    PRODUCT_SERVICE_SETTING_NOT_FOUND: {
      message: 'Appointment product service setting not found. <Ref: SW35>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SW35',
    },
    PRODUCT_SERVICE_SETTING_EXISTED: {
      message: 'Appointment product service setting is already existed. <Ref: SW36>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW36',
    },
    APPOINTMENT_SETTING_IN_USE: {
      message: 'Appointment setting is in use. <Ref: SW37>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW37',
    },
    INVALID_DATE: {
      message: 'Date is invalid. <Ref: SW38>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW38',
    },
    INVALID_DATETIME: {
      message: 'Datetime is invalid. <Ref: SW39>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW39',
    },
  },
  MOBILE_APPOINTMENT: {
    INVALID_DATETIME: {
      message: 'Datetime is invalid. <Ref: SW40>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SW40',
    },
  },
  PLATFORM: {
    PLATFORM_NOT_FOUND: {
      message: 'Platform not found. <Ref: AU41>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'AU41',
    },
  },
  NOTE: {
    NOTE_NOT_FOUND: {
      message: 'Note not found. <Ref: CU31>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CU31',
    },
    CREATOR_ERROR: {
      message: 'Creator has something wrong! <Ref: CU32>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CU32',
    },
  },
  PRODUCT: {
    CATEGORY_NOT_FOUND: {
      message: 'Product category not found. <Ref: PR01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR01',
    },
    CANNOT_UPDATE_PARENT_CATEGORY_TO_CHILD: {
      message: 'Cannot update parent of category to its child. <Ref: PR02>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR02',
    },
    CATEGORY_NAME_DUPLICATED: {
      message: 'The provided category name already exists. <Ref: PR03>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'PR03',
    },
    PARENT_CATEGORY_INACTIVE: {
      message: 'The parent category is inactive. <Ref: PR04>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR04',
    },
    PARENT_CATEGORY_NOT_FOUND: {
      message: 'Product parent category not found. <Ref: PR05>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR05',
    },
    PRODUCT_UPDATE_FAILED: {
      message: 'Product update failed. <Ref: PR12>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'PR06',
    },
    PRODUCT_NOT_FOUND: {
      message: 'Product not found. <Ref: PR11>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR11',
    },
    SKU_EXIST: {
      message: 'The provided SKU is already in use. <Ref: PR12>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'PR12',
    },
    BRANCH_NOT_FOUND: {
      message: 'Branch not found. <Ref: PR13>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR13',
    },
    CUSTOMER_GROUP_NOT_FOUND: {
      message: 'Customer group not found. <Ref: PR14>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR14',
    },
    VAT_NOT_FOUND: {
      message: 'Vat not found. <Ref: PR15>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR15',
    },
    PRICE_TIME_INVALID: {
      message: 'Price time invalid. <Ref: PR16>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR16',
    },
    PRODUCT_TYPE_NOT_FOUND: {
      message: 'Product type not found. <Ref: PR17>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR17',
    },
    PRICE_OVERLAPPING: {
      message: 'Price overlapping. <Ref: PR18>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR18',
    },
    COMMISSION_TIME_INVALID: {
      message: 'Commission time invalid. <Ref: PR19>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR19',
    },
    TITLE_NOT_FOUND: {
      message: 'Title not found. <Ref: PR20>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR20',
    },
    COMMISSION_TYPE_NOT_FOUND: {
      message: 'Commission type not found. <Ref: PR21>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR21',
    },
    COMMISSION_NOT_FOUND: {
      message: 'Commission not found. <Ref: PR22>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR22',
    },
    COMMISSION_OVERLAPPING: {
      message: 'Commission overlapping. <Ref: PR23>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR23',
    },
    LOYALTY_POINT_OVERLAPPING: {
      message: 'Loyalty point overlapping. <Ref: PR24>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR24',
    },
    LOYALTY_POINT_TIME_INVALID: {
      message: 'Loyal point time invalid. <Ref: PR25>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR25',
    },
    LOYALTY_POINT_NOT_FOUND: {
      message: 'Loyal point not found. <Ref: PR28>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR28',
    },
    TIER_NOT_FOUND: {
      message: 'Tier not found. <Ref: PR26>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR26',
    },
    UOM_NOT_FOUND: {
      message: 'UOM not found. <Ref: PR27>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR27',
    },
    LIST_PRODUCTS_BY_COMBO_IDS_FAILED: {
      message: 'List products by combo ids failed. <Ref: PR29>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'PR29',
    },
    DOSAGE_UNIT_NOT_FOUND: {
      message: 'Dosage unit not found. <Ref: PR30>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR30',
    },
    BRAND_NOT_FOUND: {
      message: 'Brand not found. <Ref: PR31>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR31',
    },
    PRICE_START_AFTER_TODAY: {
      message: 'Price start date must be after today. <Ref: PR32>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR32',
    },
    REQUIRED_FIELD: (field: string) => ({
      message: `The field '${field}' is required. <Ref: PR33>`,
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR33',
    }),
    CANNOT_IMPORT_COMBO_PRODUCT: {
      message: 'Cannot import combo product. <Ref: PR34>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR34',
    },
    LOYALTY_POINT_EARNING_RATE_INVALID: {
      message: 'Loyalty point earning rate must be a positive number and less than 100. <Ref: PR35>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR35',
    },
    SKU_INVALID: {
      message: 'SKU is invalid. <Ref: PR36>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR36',
    },
    PRODUCT_QUANTITY_INVALID_WITH_INDEX_ID: (index?: number) => ({
      message: `Product quantity is invalid with index: ${index ?? ''}. <Ref: PR41>`,
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR41',
    }),
    SKU_INVALID_WITH_INDEX_ID: (index?: number) => ({
      message: `SKU is invalid with index: ${index ?? ''}. <Ref: PR40>`,
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR40',
    }),
    PRODUCT_QUANTITY_INVALID: {
      message: 'Product quantity is invalid. <Ref: PR42>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR42',
    },
    ROUTINE_NOT_FOUND: {
      message: 'Routine not found. <Ref: PR37>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR37',
    },
    DISTRIBUTION_CHANNEL_NOT_FOUND: {
      message: 'Distribution channel not found. <Ref: PR38>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR38',
    },
    SUPPLIER_NOT_FOUND: {
      message: 'Supplier not found. <Ref: PR39>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR39',
    },
    PRODUCT_SKU_NOT_FOUND: {
      message: 'Product SKU not found. <Ref: PR43>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR43',
    },
    PRODUCT_MEDICINE_TYPE_REQUIRED: {
      message: 'Medicine type is required for medicine product. <Ref: PR44>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR44',
    },
    PRESCRIPTION_PRODUCT_NOT_FOUND: {
      message: 'Prescription product not found. <Ref: PR45>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR45',
    },
    ORDER_ITEM_COMPONENT_PRODUCT_NOT_FOUND: {
      message: 'Order item component product not found. <Ref: PR46>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR46',
    },
    PRODUCT_CONSUMABLE_NOT_FOUND: {
      message: 'Product consumable not found. <Ref: PR45>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR45',
    },
    CONSUMABLE_NOT_FOUND: {
      message: 'Consumable not found. <Ref: PR46>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR46',
    },
    CONSUMABLE_TIME_INVALID: {
      message: 'Consumable time invalid. <Ref: PR46>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR46',
    },
    SPECIAL_CONSUMABLE_NOT_FOUND: {
      message: 'Special consumable not found. <Ref: PR47>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR47',
    },
    SPECIAL_CONSUMABLE_OVERLAPPED: {
      message: 'Special consumable overlapped. <Ref: PR48>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR48',
    },
    CONSUMABLE_TYPE_ALREADY_EXISTS: {
      message: 'Consumable type already exists. <Ref: PR49>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PR49',
    },
    CONSUMABLE_TYPE_NOT_FOUND: {
      message: 'Consumable type not found. <Ref: PR50>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PR50',
    },
  },
  ORDER: {
    ORDER_NOT_FOUND: {
      message: 'Order not found. <Ref: OR01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'OR01',
    },
    TOTAL_AMOUNT_NOT_MATCH: {
      message: 'Total amount not match. <Ref: OR02>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR02',
    },
    ORDER_ITEM_RETURNED_QUANTITY_INVALID: {
      message: 'Returned quantity in order item is invalid. <Ref: OR03>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR03',
    },
    REFERENCE_CODE_REQUIRED: {
      message: 'Reference code is required. <Ref: OR02>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR04',
    },
    ORDER_STATUS_NOT_ALLOW_UPDATE: {
      message: 'Order status not allow update. <Ref: OR05>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR05',
    },
    ORDER_STATUS_NOT_ALLOW_CANCEL: {
      message: 'Order status not allow cancel. <Ref: OR06>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR06',
    },
    ORDER_FAIL_TO_UPDATE: {
      message: 'Order fail to update. <Ref: OR07>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR07',
    },
    LOYALTY_POINTS_NOT_ENOUGH: {
      message: 'Loyalty points not enough. <Ref: OR08>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR08',
    },
    UPDATE_ORDER_PAYMENT_FAILED: {
      message: 'Update order payment failed. <Ref: OR09>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR09',
    },
    ROLLBACK_ORDER_FAILED: {
      message: 'Rollback order failed. <Ref: OR10>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR10',
    },
    QUANTITY_IN_ITEM_NOT_EQUAL_QUANTITY_IN_BARCODES: {
      message: 'Quantity in order item not equal quantity in barcodes. <Ref: OR11>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR11',
    },
    QUANTITY_IN_ITEM_LESS_THAN_QUANTITY_IN_BARCODES: {
      message: 'Quantity in order item greater than quantity in barcodes. <Ref: OR12>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR12',
    },
    GET_TOTAL_AMOUNT_FAILED: {
      message: 'Get total amount failed. <Ref: OR13>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR13',
    },
    UPDATE_ORDER_STATUS_FAILED: {
      message: 'Update order status failed. <Ref: OR14>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR14',
    },
    ORDER_TYPE_NOT_FOUND: {
      message: 'Order type not found. <Ref: OR15>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'OR15',
    },
    QUANTITY_REQUIRED: {
      message: 'Quantity is required. <Ref: OR16>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR16',
    },
    CREATE_ORDER_BARCODE_FAILED: {
      message: 'Create order barcode failed. <Ref: OR17>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR17',
    },
    GET_PRESCRIPTION_THROUGH_GRPC_FAILED: {
      message: 'Get prescription through gRPC failed. <Ref: OR18>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR18',
    },
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: OR19>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'OR19',
    },
    ORDER_ALREADY_PAID: {
      message: 'Order already paid. <Ref: OR20>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR20',
    },
    ORDER_NOT_PAID: {
      message: 'Order not paid. <Ref: OR21>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'OR21',
    },
    UPDATE_PERIOD_EXPIRED: {
      message: 'Update period expired. <Ref: OR22>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR22',
    },
    UPDATE_CONSULTANT_EXPIRED: {
      message: 'Update consultant expired. <Ref: OR23>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR23',
    },
    SERVICE_WALLET_NOT_FOUND: {
      message: 'Service wallet not found. <Ref: OR23>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'OR23',
    },
    ORDER_ITEM_NOT_FOUND: {
      message: 'Order item not found. <Ref: OR24>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'OR24',
    },
    NOT_CHANGE_LOYALTY_POINT_PAYMENT_METHOD: {
      message: 'You cannot change the payment method to loyalty points. <Ref: OR25>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR23',
    },
    DUPLICATE_PAYMENT_METHOD: {
      message: 'Duplicate payment method. <Ref: OR26>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR24',
    },
    PROMOTION_NOT_FOUND: {
      message: 'Promotion not found. <Ref: OR27>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'OR27',
    },
    VOUCHER_NOT_FOUND: {
      message: 'Voucher not found. <Ref: OR28>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'OR28',
    },
    GET_LIST_ELIGIBLE_PROMOTIONS_FOR_ORDER_FAILED: {
      message: 'Get list eligible promotions for order failed. <Ref: OR29>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR29',
    },
    VOUCHER_DISCOUNT_NOT_MATCH: {
      message: 'Voucher discount not match. <Ref: OR30>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR30',
    },
    PROMOTION_BUDGET_EXCEEDED: {
      message: 'Promotion budget exceeded. <Ref: OR31>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR31',
    },
    UPDATE_SPENT_AMOUNT_IN_PROMOTIONS_FAILED: {
      message: 'Update spent amount in promotions failed. <Ref: PRM08>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'OR32',
    },
    PROMOTION_NOT_CONCURRENT: {
      message: 'Promotion not concurrent. <Ref: OR33>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR33',
    },
    ONCE_PROMOTION_EACH_TYPE: {
      message: 'Once promotion each type. <Ref: OR34>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR34',
    },
    ORDER_ITEM_LINE_ID_REQUIRED: {
      message: 'Order item line id is required. <Ref: OR35>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR35',
    },
    ORDER_ITEM_COMPONENT_PRODUCT_NOT_FOUND: {
      message: 'Order item component product not found. <Ref: OR36>',
      statusCode: HttpStatus.NOT_FOUND,
    },
    MORE_THAN_ONE_AMBASSADOR_VOUCHER_FOUND: {
      message: 'More than one ambassador voucher found. <Ref: OR36>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR36',
    },
    PROMOTION_REQUIRED: {
      message: 'Promotion is required. <Ref: OR37>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR37',
    },
    INVALID_VOUCHER_TYPE: {
      message: 'Invalid voucher type. <Ref: OR36>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'OR36',
    },
  },
  WAREHOUSE: {
    EXPORT_REQUEST_NOT_FOUND: {
      message: 'Export request not found. <Ref: WA01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA01',
    },
    EXPORT_REQUEST_STATUS_NOT_OPEN: {
      message: 'Export request status is not open. <Ref: WA02>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA02',
    },
    EXPORT_REQUEST_STATUS_NOT_NEW: {
      message: 'Export request status is not new. <Ref: WA03>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA03',
    },
    CATEGORY_NOT_FOUND: {
      message: 'Category not found. <Ref: WA04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA04',
    },
    IMPORT_REQUEST_NOT_FOUND: {
      message: 'Import request not found. <Ref: WA05>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA05',
    },
    IMPORT_REQUEST_NOT_OPEN: {
      message: 'Import request not open. <Ref: WA06>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA06',
    },
    IMPORT_REQUEST_NOT_NEW: {
      message: 'Import request not new. <Ref: WA07>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA07',
    },
    STOCK_ZONE_NOT_FOUND: {
      message: 'Stock zone not found. <Ref: WA08>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA08',
    },
    BARCODE_NOT_FOUND: {
      message: 'Barcode not found. <Ref: WA09>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA09',
    },
    EXPORT_REQUEST_ITEM_NOT_FOUND: {
      message: 'Export request item not found. <Ref: WA10>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA10',
    },
    EXPORT_TRANSACTION_NOT_FOUND: {
      message: 'Export transaction not found. <Ref: WA11>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA11',
    },
    DUPLICATED_TRANSACTION_ITEM: {
      message: 'Duplicated transaction item. <Ref: WA12>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA12',
    },
    CODE_EXPORT_REQUEST_EXIST: {
      message: 'The export request code already exists on the system. Please try again. <Ref: WA13>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA13',
    },
    CODE_IMPORT_REQUEST_EXIST: {
      message: 'The import request code already exists on the system. Please try again. <Ref: WA14>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA14',
    },
    STOCK_SHORTAGE: {
      message: 'Not enough stock for products. <Ref: WA15>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA15',
    },
    EXPORT_TRANSACTION_CANNOT_CANCEL: {
      message: 'Export transaction cannot be canceled. <Ref: WA16>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA16',
    },
    BARCODE_EXISTED: {
      message: 'Barcode existed. <Ref: WA17>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA17',
    },
    EXPORT_TRANSACTION_CODE_EXISTED: {
      message: 'Export transaction code existed. <Ref: WA18>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA18',
    },
    IMPORT_TRANSACTION_CODE_ALREADY_EXIST: {
      message: 'Import transaction code already existed. <Ref: WA19>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA19',
    },
    IMPORT_REQUEST_ITEM_NOT_FOUND: {
      message: 'Export request item not found. <Ref: WA20>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA20',
    },
    INSUFFICIENT_IMPORT_QUANTITY: {
      message: 'Insufficient quantity for import request item. <Ref: WA21>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA21',
    },
    IMPORT_TRANSACTION_CANNOT_CANCEL: {
      message: 'Import transaction cannot be canceled. <Ref: WA22>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA22',
    },
    IMPORT_TRANSACTION_NOT_FOUND: {
      message: 'Import transaction not found. <Ref: WA23>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA23',
    },
    WAREHOUSE_TRANSFER_NOT_FOUND: {
      message: 'Warehouse transfer not found. <Ref: WA30>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA30',
    },
    WAREHOUSE_TRANSFER_NOT_NEW: {
      message: 'Warehouse transfer not new. <Ref: WA31>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA31',
    },
    CODE_WAREHOUSE_TRANSFER_EXIST: {
      message: 'The code already exists on the system. Please try again. <Ref: WA32>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA32',
    },
    ZONE_TRANSFER_CODE_EXIST: {
      message: 'The code already exists on the system. Please try again. <Ref: WA33>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA33',
    },
    ZONE_TRANSFER_NOT_FOUND: {
      message: 'Zone transfer not found. <Ref: WA34>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA34',
    },
    INSUFFICIENT_EXPORT_QUANTITY: {
      message: 'Insufficient quantity for export request item. <Ref: WA35>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA35',
    },
    DIFFERENT_WAREHOUSES_REQUIRED: {
      message: 'The import warehouse and export warehouse must be different. <Ref: WA36>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA36',
    },
    DIFFERENT_ZONES_REQUIRED: {
      message: 'The import zone and export zone must be different. <Ref: WA37>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA37',
    },
    EXPORT_REQUEST_DELETE_FAILED: {
      message: 'Delete export request failed. <Ref: WA38>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA38',
    },
    IMPORT_REQUEST_DELETE_FAILED: {
      message: 'Delete import request failed. <Ref: WA39>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA39',
    },
    EXPORT_TRANSACTION_CREATE_FAILED: {
      message: 'Create export transaction failed. <Ref: WA40>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA40',
    },
    IMPORT_TRANSACTION_CREATE_FAILED: {
      message: 'Create import transaction failed. <Ref: WA41>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA41',
    },
    EXPORT_TRANSACTION_DELETE_FAILED: {
      message: 'Delete export transaction failed. <Ref: WA42>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA42',
    },
    IMPORT_TRANSACTION_DELETE_FAILED: {
      message: 'Delete import transaction failed. <Ref: WA43>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA43',
    },
    BARCODE_REQUIRED: {
      message: 'Barcode is required. <Ref: WA44>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA44',
    },
    EXPORT_REQUEST_CREATE_FAILED: {
      message: 'Create export request failed. <Ref: WA45>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA45',
    },
    EXPORT_REQUEST_CANCEL_FAILED: {
      message: 'Cancel export request failed. <Ref: WA46>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA46',
    },
    CANNOT_CANCEL_EXPORT_REQUEST: {
      message: 'Cannot cancel export request. <Ref: WA47>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA47',
    },
    CANNOT_CLOSE_EXPORT_REQUEST: {
      message: 'Cannot close export request. <Ref: WA48>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA48',
    },
    IMPORT_REQUEST_CREATE_FAILED: {
      message: 'Create import request failed. <Ref: WA49>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA49',
    },
    IMPORT_REQUEST_CANCEL_FAILED: {
      message: 'Cancel import request failed. <Ref: WA50>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA50',
    },
    CANNOT_CANCEL_IMPORT_REQUEST: {
      message: 'Cannot cancel import request. <Ref: WA51>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA51',
    },
    CANNOT_CLOSE_IMPORT_REQUEST: {
      message: 'Cannot close import request. <Ref: WA52>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA52',
    },
    CREATE_ORDER_BARCODE_FAILED: {
      message: 'Create order barcode failed. <Ref: WA53>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'WA53',
    },
    CANNOT_DUPLICATE_EXPORT_REQUEST: {
      message: 'Cannot duplicate export request. <Ref: WA54>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA54',
    },
    CANNOT_DUPLICATE_IMPORT_REQUEST: {
      message: 'Cannot duplicate import request. <Ref: WA55>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA55',
    },
    INVALID_SORT_BY: {
      message: 'Invalid sort by. <Ref: WA56>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA56',
    },
    IMPORT_WAREHOUSE_ID_REQUIRED: {
      message: 'The import warehouse id is required. <Ref: WA57>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA57',
    },
    EXPORT_WAREHOUSE_ID_REQUIRED: {
      message: 'The export warehouse id is required. <Ref: WA58>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'WA58',
    },
    EXPORT_WAREHOUSE_NOT_FOUND: {
      message: 'The export warehouse not found. <Ref: WA59>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA59',
    },
    IMPORT_WAREHOUSE_NOT_FOUND: {
      message: 'The import warehouse not found. <Ref: WA60>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'WA60',
    },
  },
  CLINIC: {
    CATEGORY_NOT_FOUND: {
      message: 'Category not found. <Ref: CL01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL01',
    },
    VISIT_NOT_FOUND: {
      message: 'Visit not found. <Ref: CL02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL02',
    },
    QUEUE_NOT_FOUND: {
      message: 'Queue not found. <Ref: CL03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL03',
    },
    VISIT_MOVEMENT_NOT_FOUND: {
      message: 'Visit movement not found. <Ref: CL04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL04',
    },
    QUEUE_TYPE_NOT_FOUND: {
      message: 'Queue type not found. <Ref: CL05>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL05',
    },
    CHECKUP_COUNT_NOT_FOUND: {
      message: 'Prioritized checkup count not found. <Ref: CL06>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL06',
    },
    QUEUE_EXISTED: {
      message: 'Queue existed. <Ref: CL07>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL07',
    },
    QUEUE_TYPE_EXISTED: {
      message: 'Queue type existed. <Ref: CL08>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL08',
    },
    PRIORITIZED_CHECKUP_COUNT_EXISTED: {
      message: 'Prioritized checkup count existed. <Ref: CL09>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL09',
    },
    CUSTOMER_ACTIVE: {
      message: 'Customer is active. <Ref: CL10>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL10',
    },
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: CL11>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL12',
    },
    QUEUE_NOT_ACCEPTING_CUSTOMERS: {
      message: 'The default queue is not accepting customers. <Ref: CL13>',
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      errorCode: 'CL13',
    },
    VISIT_ALREADY_ENDED: {
      message: 'Visit already ended. <Ref: CL30>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL30',
    },
    PRESCRIPTION: {
      PRESCRIPTION_NOT_FOUND: {
        message: 'Prescription not found. <Ref: CL14>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'CL14',
      },
      PRESCRIPTION_EXISTED: {
        message: 'Prescription existed. <Ref: CL15>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'CL15',
      },
      UPDATE_ACTUAL_PURCHASE_QUANTITY_FAILED: {
        message: 'Update actual purchase quantity failed. <Ref: CL30>',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        errorCode: 'CL30',
      },
      CREATE_PRESCRIPTION_ITEMS_FAILED: {
        message: 'Create prescription items failed. <Ref: CL31>',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        errorCode: 'CL31',
      },
      PRESCRIPTION_ITEM_NOT_FOUND: {
        message: 'Prescription item not found. <Ref: CL33>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'CL33',
      },
      PRESCRIPTION_ITEM_NOT_ADDITIONAL: {
        message: 'Prescription item is not additional item from order. <Ref: CL34>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'CL34',
      },
    },
    SERVICE_USAGE_EXISTED: {
      message: 'Service usage existed. <Ref: CL16>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL16',
    },
    SERVICE_USAGE_NOT_FOUND: {
      message: 'Service usage not found. <Ref: CL17>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL17',
    },
    SERVICE_USAGE_QUANTITY_INVALID: {
      message: 'Service usage quantity invalid. <Ref: CL18>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL18',
    },
    SERVICE_WALLET_NOT_FOUND: {
      message: 'Service not found. <Ref: CL19',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL19',
    },
    SERVICE_USAGE_STATUS_DOING_NOT_FOUND: {
      message: 'Service usage with status doing not found. <Ref: CL20>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL21',
    },
    CREATE_SERVICE_WALLETS_FAILED: {
      message: 'Create service wallets failed. <Ref: CL22>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CL22',
    },
    DELETE_SERVICE_WALLETS_FAILED: {
      message: 'Delete service wallets failed. <Ref: CL23>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CL23',
    },
    SERVICE_WALLET_QUANTITY_NOT_ENOUGH: {
      message: 'Service wallet quantity not enough. <Ref: CL24>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL24',
    },
    UPDATE_SERVICE_WALLETS_FAILED: {
      message: 'Update service wallets failed. <Ref: CL25>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CL25',
    },
    REVIEW_EXISTED: {
      message: 'Review already exists. <Ref: CL26>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CL26',
    },
    REVIEW_NOT_FOUND: {
      message: 'Review not found. <Ref: CL27>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL27',
    },
    NOT_PERMIT_TO_CREATE_REVIEW: {
      message: 'User not permit to create review. <Ref: CL28>',
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'CL28',
    },
    GET_ORDERS_GRPC_FAILED: {
      message: 'Get orders through gRPC failed. <Ref: CL29>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CL29',
    },
    STAFF_NOT_FOUND: {
      message: 'Staff not found. <Ref: CL30>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL30',
    },
    REVIEW_LINK_EXPIRED: {
      message: 'Review link expired. <Ref: CL31>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL31',
    },
    GET_RE_EXAMINATION_DATES_GRPC_FAILED: {
      message: 'Get re-examination dates through gRPC failed. <Ref: CL32>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CL32',
    },
    UPDATE_VISIT_CASHIER_FAILED: {
      message: 'Update visit cashier failed. <Ref: CL33>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CL33',
    },
    TREATMENT_DOSE_NOT_FOUND: {
      message: 'Treatment dose not found. <Ref: CL33>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL33',
    },
    PRODUCT_ACTIVE_INGREDIENT_NOT_FOUND: {
      message: 'Product active ingredient not found. <Ref: CL34>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CL34',
    },
    TREATMENT_DOSE_ALREADY_COMPLETED: {
      message: 'Treatment dose already completed. <Ref: CL35>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL35',
    },
    TREATMENT_DOSE_ALREADY_EXISTS: {
      message: 'Treatment dose already exists. <Ref: CL36>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL36',
    },
    OVERDOSE_DETECTED: {
      message: 'Customer has already taken an overdose. <Ref: CL37>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL37',
    },
    COMPLAINT_ALREADY_EXISTS: {
      message: 'Complaint already exists. <Ref: CL38>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL38',
    },
    VISIT_CHECKUP_FORM_NOT_FILLED: {
      message: 'Visit checkup form not filled. <Ref: CL39>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CL39',
    },
    COMPLAINT_CREATING: {
      message: 'Complaint is being created. <Ref: CL39>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CL40',
    },
  },
  FORM: {
    FORM_NOT_FOUND: {
      message: 'Form not found. <Ref: FO01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'FO01',
    },
    FIELD_NOT_FOUND: {
      message: 'Field not found. <Ref: FO02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'FO02',
    },
    FORM_RESPONSE_NOT_FOUND: {
      message: 'Form response not found. <Ref: FO03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'FO03',
    },
    FIELD_RESPONSE_NOT_FOUND: {
      message: 'Field response not found. <Ref: FO04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'FO04',
    },
    FORM_RESPONSE_ALREADY_EXISTS: {
      message: 'Form response already exists. <Ref: FO05>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'FO05',
    },
    INVALID_FIELD_METADATA: {
      message: 'Invalid field metadata. <Ref: FO06>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'FO06',
    },
    USER_NOT_PERMIT_TO_UPDATE: {
      message: 'User not permit to update. <Ref: FO07>',
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'FO07',
    },
    VISIT_ALREADY_ENDED: {
      message: 'Visit has already ended. <Ref: FO08>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'FO08',
    },
    DOCTOR_ADVICE_EXISTED: {
      message: 'Doctor advice already exists. <Ref: FO09>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'FO09',
    },
    DOCTOR_ADVICE_NOT_FOUND: {
      message: 'Doctor advice not found. <Ref: FO10>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'FO10',
    },
    FORM_FILLED_BY_PHARMACIST_CANNOT_UPDATE: {
      message: 'Form filled by pharmacist cannot be updated by non-pharmacist. <Ref: FO11>',
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'FO11',
    },
    NOT_PERMIT_TO_UPDATE_DOCTOR_ADVICE: {
      message: 'User not permit to update this doctor advice. <Ref: FO11>',
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'FO11',
    },
  },
  CALL: {
    CALL_EXISTED: {
      message: 'Call result already exists. <Ref: CS01>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CS01',
    },
    CALL_NOT_FOUND: {
      message: 'Call result not found. <Ref: CS02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CS02',
    },
    TITLE_NOT_FOUND: {
      message: 'Title not found. <Ref: CS03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CS03',
    },
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: CS04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CS04',
    },
    CALL_TASK_NOT_FOUND: {
      message: 'Call task not found. <Ref: CS05>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CS05',
    },
    CALL_RESULT_NOT_FOUND: {
      message: 'Call result not found. <Ref: CS06>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CS06',
    },
    INVALID_CUSTOMER_PHONE: {
      message: 'Invalid customer phone. <Ref: CS07>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CS07',
    },
    PIC_NOT_FOUND: {
      message: 'PIC not found. <Ref: CS08>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CS08',
    },
    INVALID_CALL_TYPE: {
      message: 'Invalid call type. <Ref: CS09>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CS09',
    },
    FORCE_UPDATE_ALREADY: {
      message: 'Force update is already in progress. <Ref: CS10>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CS10',
    },
    FORCE_UPDATE_ERROR: {
      message: 'Force update failed. <Ref: CS11>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'CS11',
    },
    NOTE_NOT_FOUND: {
      message: 'Note not found. <Ref: CS12>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CS12',
    },
    NOTE_NOT_ALLOW_TO_DELETE: {
      message: 'Note not allowed to delete. <Ref: CS13>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CS13',
    },
  },
  COMPLAINT: {
    STAFF_NOT_FOUND: {
      message: 'Staff not found. <Ref: CP01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP01',
    },
    BRANCH_NOT_FOUND: {
      message: 'Branch not found. <Ref: CP02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP02',
    },
    TITLE_NOT_FOUND: {
      message: 'Title not found. <Ref: CP03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP03',
    },
    LEVEL_NOT_FOUND: {
      message: 'Level not found. <Ref: CP04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP04',
    },
    STATUS_NOT_FOUND: {
      message: 'Status not found. <Ref: CP05>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP05',
    },
    CONTACT_SOURCE_NOT_FOUND: {
      message: 'Contact source not found. <Ref: CP06>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP06',
    },
    TOPIC_NOT_FOUND: {
      message: 'Topic not found. <Ref: CP07>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP07',
    },
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: CP08>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP08',
    },
    DEPARTMENT_NOT_FOUND: {
      message: 'Department not found. <Ref: CP09>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP09',
    },
    TYPE_NOT_FOUND: {
      message: 'Type not found. <Ref: CP10>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP10',
    },
    SCOPE_NOT_FOUND: {
      message: 'Scope not found. <Ref: CP11>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP11',
    },
    GROUP_TOPIC_NOT_FOUND: {
      message: 'Group topic not found. <Ref: CP12>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP12',
    },
    GROUP_TOPIC_NOT_MATCH_TITLE: {
      message: 'Group topic not match title. <Ref: CP13>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CP13',
    },
    TOPIC_NOT_MATCH_GROUP_TOPIC: {
      message: 'Topic not match group topic. <Ref: CP14>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CP14',
    },
    RATING_INVALID: {
      message: 'Rating is invalid. <Ref: CP15>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CP15',
    },
    COMPLAINT_NOT_FOUND: {
      message: 'Complaint not found. <Ref: CP16>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP16',
    },
    INSTRUCTION_NOT_FOUND: {
      message: 'Instruction not found. <Ref: CP17>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP17',
    },
    INSTRUCTION_ALREADY_EXISTS: {
      message: 'Instruction already exists for this branch, title, and topic. <Ref: CP18>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CP18',
    },
    INSTRUCTION_COMPLETION_NOT_FOUND: {
      message: 'Instruction completion not found. <Ref: CP19>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP19',
    },
    VISIT_NOT_FOUND: {
      message: 'Visit not found. <Ref: CP20>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CP20',
    },
    CUSTOMER_NOT_MATCH_VISIT: {
      message: 'Customer not match visit. <Ref: CP21>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CP21',
    },
  },
  CONSULTING_VIP: {
    CREATOR_ERROR: {
      message: 'Creator has something wrong! <Ref: SV01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SV01',
    },
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: SV02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SV02',
    },
    CATEGORY_VIP_NOT_FOUND: {
      message: 'Product category vip not found. <Ref: SV03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SV03',
    },
    CONSULTING_VIP_NOT_FOUND: {
      message: 'Consulting vip not found. <Ref: SV04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'SV04',
    },
    INVALID_CONSULTING_VIP: {
      message: 'Invalid consulting vip. <Ref: SV05>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'SV05',
    },
    VIP_CONSULTING_EXISTED: {
      message: 'The vip consulting already exists in the system. <Ref: SV06>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'SV06',
    },
  },
  NOTIFICATION: {
    SMS_NOT_OPTED_IN: {
      message: 'This customer does not opt to receive SMS. <Ref: SV01>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT01',
    },
    INVALID_PHONE_NUMBER: {
      message: 'Invalid phone number. <Ref: NT02>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT02',
    },
    SMS_NOT_CONFIGURED: {
      message: 'SMS is not configured. <Ref: NT03>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT03',
    },
    EMAIL_NOT_CONFIGURED: {
      message: 'Email is not configured. <Ref: NT04>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT04',
    },
    ZALO_NOT_CONFIGURED: {
      message: 'Zalo is not configured. <Ref: NT05>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT05',
    },
    EMAIL_SUBJECT_REQUIRED: {
      message: 'Email subject is required for EMAIL channel. <Ref: NT17>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT17',
    },
    ZALO_INIT_TOKENS_FAILED: {
      message: 'Failed to initialize Zalo tokens. <Ref: NT06>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'NT06',
    },
    ZALO_SEND_OTP_FAILED: {
      message: 'Failed to send OTP to customer. <Ref: NT07>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'NT07',
    },
    FORMAT_BODY_TO_SEND_FAILED: {
      message: 'Failed to format body to send zalo. <Ref: NT08>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'NT08',
    },
    ZALO_ZNS_CHARGE_FAILED: {
      message: 'Failed to charge zalo zns. <Ref: NT09>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'NT09',
    },
    INVALID_ZNS_TEMPLATE_ID: {
      message: 'Invalid zns template id. <Ref: NT10>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT10',
    },
    INVALID_REFRESH_TOKEN: {
      message: 'Invalid refresh token. <Ref: NT11>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT11',
    },
    ZALO_INIT_ACCESS_TOKEN_BY_REFRESH_TOKEN_FAILED: {
      message: 'Failed to initialize access token by refresh token. <Ref: NT12>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'NT12',
    },
    INVALID_OR_EXPIRED_ZALO_STATE: {
      message: 'Invalid or expired zalo state. <Ref: NT13>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NT13',
    },
    APPOINTMENT_NOT_FOUND: {
      message: 'Appointment not found. <Ref: NT14>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'NT14',
    },
    NOTIFICATION_TEMPLATE_NOT_FOUND: {
      message: 'Notification template not found. <Ref: NT15>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'NT15',
    },
    NOTIFICATION_TEMPLATE_PARAM_NOT_FOUND: {
      message: 'Notification template param not found. <Ref: NT16>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'NT16',
    },
  },
  REPORT: {
    REPORT_CLINIC_USAGE_NOT_FOUND: {
      message: 'Report clinic usage not found. <Ref: RP01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'RP01',
    },
    REPORT_CLINIC_USAGE_NOT_ALLOWED_TIME: {
      message: 'Report clinic usage is past time allowed to update. <Ref: RP02>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'RP02',
    },
    REPORT_SERVICE_ATTRITION_REASON_NOT_FOUND: {
      message: 'Attrition reason not found. <Ref: RP03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'RP03',
    },
    REPORT_SERVICE_ATTRITION_BASE_NOT_FOUND: {
      message: 'Attrition base not found. <Ref: RP04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'RP04',
    },
    ERROR_GET_REPORT_METABASE: {
      message: 'Error get report metabase. <Ref: RP05>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'RP05',
    },
    ERROR_UPDATE_REPORT_METABASE: {
      message: 'Error update report metabase. <Ref: RP06>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'RP06',
    },
    SOME_ROLES_NOT_FOUND: {
      message: 'Some roles not found. <Ref: RP07>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'RP07',
    },
    NOT_PERMIT_TO_VIEW_REPORT_METABASE: {
      message: 'User not permit to view report metabase. <Ref: RP08>',
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'RP08',
    },
  },
  PROMOTION: {
    SOME_CATEGORIES_NOT_FOUND: {
      message: 'Some categories not found. <Ref: PRM01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM01',
    },
    SOME_TIERS_NOT_FOUND: {
      message: 'Some tiers not found. <Ref: PRM02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM02',
    },
    SOME_CUSTOMERS_NOT_FOUND: {
      message: 'Some customers not found. <Ref: PRM03>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM03',
    },
    SOME_PRODUCTS_NOT_FOUND: {
      message: 'Some products not found. <Ref: PRM04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM04',
    },
    PROMOTION_NOT_FOUND: {
      message: 'Promotion not found. <Ref: PRM05>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM05',
    },
    PROMOTION_CODE_ALREADY_EXISTS: {
      message: 'Promotion code already exists. <Ref: PRM06>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'PRM06',
    },
    VOUCHER_NOT_FOUND: {
      message: 'Voucher not found. <Ref: PRM07>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM07',
    },
    PROMOTION_TYPE_NOT_SUPPORTED: {
      message: 'Promotion type not supported. <Ref: PRM08>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM08',
    },
    ITEMS_QUANTITY_DISCOUNT_INVALID_QUANTITY: {
      message: 'Items quantity discount invalid quantity. <Ref: PRM09>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM09',
    },
    SKU_REQUIRED: {
      message: 'SKU is required. <Ref: PRM10>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM10',
    },
    INVALID_DISCOUNT_RATE: {
      message: 'Invalid discount rate. <Ref: PRM11>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM11',
    },
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: PRM12>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM12',
    },
    PROMOTION_STATUS_NOT_ALLOWED: {
      message: 'Done or canceled promotion cannot be updated. <Ref: PRM13>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM13',
    },
    INSUFFICIENT_BUDGET: {
      message: 'Insufficient budget. <Ref: PRM14>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM14',
    },
    PROMOTION_CANNOT_CANCEL: {
      message: 'Promotion with status done cannot be canceled. <Ref: PRM15>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM15',
    },
    PRODUCT_NOT_FOUND: {
      message: 'Product not found. <Ref: PRM16>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM16',
    },
    AMBASSADOR_VOUCHER_NOT_FOUND: {
      message: 'Ambassador voucher not found. <Ref: PRM17>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRM17',
    },
    CUSTOMER_ALREADY_USED_THIS_AMBASSADOR_VOUCHER: {
      message: 'Customer already used this ambassador voucher. <Ref: PRM18>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM18',
    },
    CUSTOMER_CANNOT_USE_THEIR_OWN_AMBASSADOR_VOUCHER: {
      message: 'Customer cannot use their own ambassador voucher. <Ref: PRM19>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM19',
    },
    CUSTOMER_ALREADY_HAS_ORDER_WITH_SERVICE: {
      message: 'Customer already has order with service. <Ref: PRM20>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM20',
    },
    ORDER_ITEMS_DO_NOT_CONTAIN_SERVICE: {
      message: 'Order items do not contain service. <Ref: PRM21>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM21',
    },
    CUSTOMER_HAS_NO_PAID_OR_EXPORTED_ORDER: {
      message: 'Customer has no paid or exported order. <Ref: PRM17>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM22',
    },
    CREATE_AMBASSADOR_VOUCHER_USAGE_FAILED: {
      message: 'Create ambassador voucher usage failed. <Ref: PRM23>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'PRM23',
    },
    DELETE_AMBASSADOR_VOUCHER_USAGE_FAILED: {
      message: 'Delete ambassador voucher usage failed. <Ref: PRM24>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'PRM24',
    },
    FIND_VOUCHER_BY_ID_FAILED: {
      message: 'Find voucher by id failed. <Ref: PRM25>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'PRM25',
    },
    VOUCHER_EXPIRED: {
      message: 'Voucher expired. <Ref: PRM26>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM26',
    },
    TOTAL_SERVICE_MINIMUM_AMOUNT_NOT_REACHED: {
      message: 'Total service minimum amount not reached. <Ref: PRM27>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRM27',
    },
  },
  PRINTING: {
    PRINTER_ALREADY_EXISTS: {
      message: 'The printer name already exists. <Ref: PRT01>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'PRT01',
    },
    PRINTER_NOT_FOUND: {
      message: 'Printer not found. <Ref: PRT02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PRT02',
    },
    PRINTER_OFFLINE: {
      message: 'Printer is offline. <Ref: PRT03>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PRT03',
    },
    CERTIFICATE_NOT_FOUND: {
      message: 'Digital certificate file not found. <Ref: PRT04>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'PRT04',
    },
    SIGNING_ERROR: {
      message: 'Error signing request. <Ref: PRT05>',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'PRT05',
    },
  },
  PURCHASING: {
    SUPPLIER: {
      SUPPLIER_NOT_FOUND: {
        message: 'Supplier not found. <Ref: PU01>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'PU01',
      },
      NAME_ALREADY_EXISTS: {
        message: 'Supplier name already exists. <Ref: PU02>',
        statusCode: HttpStatus.CONFLICT,
        errorCode: 'PU02',
      },
      PARENT_SUPPLIER_NOT_FOUND: {
        message: 'Parent supplier not found. <Ref: PU03>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'PU03',
      },
      PARENT_SUPPLIER_IS_SELF: {
        message: 'Parent supplier is self. <Ref: PU04>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PU04',
      },
      CODE_ALREADY_EXISTS: {
        message: 'Supplier code already exists. <Ref: PU05>',
        statusCode: HttpStatus.CONFLICT,
        errorCode: 'PU05',
      },
    },
    PRICE: {
      PRODUCT_NOT_FOUND: {
        message: 'Product not found. <Ref: PUR11>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'PU11',
      },
      PRICE_TIME_INVALID: {
        message: 'Price time invalid. <Ref: PU12>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PU12',
      },
      PRICE_START_AFTER_TODAY: {
        message: 'Price start date must be after today. <Ref: PU13>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PU13',
      },
      VAT_NOT_FOUND: {
        message: 'Vat not found. <Ref: PU14>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'PU14',
      },
      PRICE_OVERLAPPING: {
        message: 'Price overlapping. <Ref: PU15>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PU15',
      },
    },
    ORDER: {
      ORDER_NOT_FOUND: {
        message: 'Order not found. <Ref: PO21>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'PO21',
      },
      ORDER_STATUS_NOT_ALLOW_UPDATE: {
        message: 'Order status not allow update. <Ref: PO22>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PO22',
      },
      ORDER_CODE_EXIST: {
        message: 'Order code already exists. <Ref: PO23>',
        statusCode: HttpStatus.CONFLICT,
        errorCode: 'PO23',
      },
      SOME_PRODUCTS_NOT_FOUND: {
        message: 'Some products not found. <Ref: PO24>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'PO24',
      },
      ORDER_EMPTY: {
        message: 'Order is empty. <Ref: PO25>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PO25',
      },
      ORDER_STATUS_NOT_ALLOW_SEND: {
        message: 'Order status not allow send. <Ref: PO26>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PO26',
      },
      ORDER_STATUS_FAILED_TO_UPDATE: {
        message: 'Order status failed to update. <Ref: PO27>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PO27',
      },
      ORDER_ITEM_RETURNED_QUANTITY_INVALID: {
        message: 'Returned quantity in order item is invalid. <Ref: PO28>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PO28',
      },
      ORDER_STATUS_NOT_ALLOW_CANCEL: {
        message: 'Order status not allow cancel. <Ref: PO29>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'PO29',
      },
    },
  },
  INTEGRATION: {
    FAILED_TO_SIGN_IN_FOR_BRANCH: {
      message: 'Failed to sign in for branch. <Ref: IN01>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'IN01',
    },
    ERROR_ADDING_DOCTOR: {
      message: 'Error adding doctor. <Ref: IN02>',
      statusCode: HttpStatus.BAD_GATEWAY,
      errorCode: 'IN02',
    },
    MISSING_DOCTOR_INTERCONNECT_CODE_OR_PASSWORD: {
      message: 'Missing doctor interconnect code or password. <Ref: IN03>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'IN03',
    },
    MISSING_BRANCH_INTERCONNECT_CODE_OR_PASSWORD: {
      message: 'Missing branch interconnect code or password. <Ref: IN04>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'IN04',
    },
    ERROR_SIGNING_IN_FOR_DOCTOR: {
      message: 'Error signing in for doctor. <Ref: IN05>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'IN05',
    },
    SOME_PRESCRIPTIONS_NOT_FOUND: {
      message: 'Some prescriptions not found. <Ref: IN06>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'IN06',
    },
    WRONG_BRANCH_INTERCONNECT_CODE_OR_PASSWORD: {
      message: 'Wrong branch interconnect code or password. <Ref: IN07>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'IN07',
    },
    DOCTOR_NOT_FOUND_OR_NOT_VERIFIED: {
      message: 'Doctor not found or not verified. <Ref: IN08>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'IN08',
    },
    WRONG_DOCTOR_INTERCONNECT_CODE_OR_PASSWORD: {
      message: 'Wrong doctor interconnect code or password. <Ref: IN09>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'IN09',
    },
    DOCTOR_NOT_ADDED_TO_BRANCH: {
      message: 'Doctor not added to branch. <Ref: IN10>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'IN10',
    },
    DISEASES: {
      DISEASE_ALREADY_EXISTS: {
        message: 'Disease already exists. <Ref: IN01>',
        statusCode: HttpStatus.CONFLICT,
        errorCode: 'IN01',
      },
      DISEASE_NOT_FOUND: {
        message: 'Disease not found. <Ref: IN02>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'IN02',
      },
      DISEASE_NAME_REQUIRED: {
        message: 'Disease name is required. <Ref: IN03>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN03',
      },
      DISEASE_CODE_REQUIRED: {
        message: 'Disease code is required. <Ref: IN04>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN04',
      },
    },
    ELECTRONIC_INVOICES: {
      SOME_INVOICES_NOT_FOUND: {
        message: 'Some invoices not found. <Ref: IN11>',
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: 'IN11',
      },
      SOME_INVOICES_NOT_VERIFIED: {
        message: 'Some invoices not verified. <Ref: IN12>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN12',
      },
      FAILED_TO_GET_MISA_ACCESS_TOKEN: {
        message: 'Failed to get misa access token. <Ref: IN13>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN13',
      },
      SOME_INVOICES_ALREADY_APPROVED: {
        message: 'Some invoices already approved. <Ref: IN14>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN14',
      },
      SOME_INVOICES_ALREADY_SENT: {
        message: 'Some invoices already sent. <Ref: IN15>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN15',
      },
      FAILED_TO_SEND_INVOICES_TO_MISA: {
        message: 'Failed to send invoices to misa. <Ref: IN16>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN16',
      },
      SOME_INVOICES_LACK_ORG_INV_NO: {
        message: 'Some invoices lack org inv no. <Ref: IN17>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN17',
      },
      SOME_INVOICES_ALREADY_PUBLISHED: {
        message: 'Some invoices already published. <Ref: IN18>',
        statusCode: HttpStatus.BAD_REQUEST,
        errorCode: 'IN18',
      },
    },
  },
  MOBILE_SERVICE: {
    APP_VERSION_NOT_FOUND: {
      message: 'App version not found. <Ref: MB01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'MB01',
    },
  },
  LEAD: {
    STATUS_NOT_FOUND: {
      message: 'Status not found. <Ref: LE01>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE01',
    },
    CHECKLIST_NOT_FOUND: {
      message: 'Checklist not found. <Ref: LE02>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE02',
    },
    EVALUATION_METRIC_ALREADY_EXISTS: {
      message: 'Evaluation metric already exists. <Ref: LE03>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE03',
    },
    EVALUATION_METRIC_NOT_FOUND: {
      message: 'Evaluation metric not found. <Ref: LE04>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE04',
    },
    EVALUATION_METRIC_INDICATOR_ALREADY_EXISTS: {
      message: 'Evaluation metric indicator already exists. <Ref: LE05>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE05',
    },
    EVALUATION_METRIC_INDICATOR_NOT_FOUND: {
      message: 'Evaluation metric indicator not found. <Ref: LE06>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE06',
    },
    LEAD_TYPE_NAME_ALREADY_EXISTS: {
      message: 'Lead type name already exists. <Ref: LE07>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE07',
    },
    LEAD_TYPE_OVERLAPPING: {
      message: 'Lead type overlapping. <Ref: LE08>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'LE08',
    },
    LEAD_TYPE_NOT_FOUND: {
      message: 'Lead type not found. <Ref: LE09>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE09',
    },
    CAMPAIGN_ALREADY_EXISTS: {
      message: 'Campaign already exists. <Ref: LE10>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE10',
    },
    CAMPAIGN_NOT_FOUND: {
      message: 'Campaign not found. <Ref: LE11>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE11',
    },
    CUSTOMER_NOT_FOUND: {
      message: 'Customer not found. <Ref: LE12>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE12',
    },
    STAFF_NOT_FOUND: {
      message: 'Staff not found. <Ref: LE13>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE13',
    },
    INITIAL_STATUS_NOT_FOUND: {
      message: 'Initial status not found. <Ref: LE14>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE14',
    },
    LEAD_NOT_FOUND: {
      message: 'Lead not found. <Ref: LE15>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE15',
    },
    PHONE_LEAD_ALREADY_EXISTS: {
      message: 'Phone lead already exists. <Ref: LE16>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE16',
    },
    STATUS_NOT_ALLOWED: {
      message: 'Status not allowed. <Ref: LE16>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'LE16',
    },
    LEAD_ALREADY_HAVE_THIS_INDICATOR: {
      message: 'Lead already have this indicator. <Ref: LE17>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'LE17',
    },
    LEAD_DOES_NOT_HAVE_THIS_INDICATOR: {
      message: 'Lead does not have this indicator. <Ref: LE18>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'LE18',
    },
    ACNE_LOCATION_NAME_ALREADY_EXISTS: {
      message: 'Acne location name already exists. <Ref: LE19>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE19',
    },
    ACNE_LOCATION_NOT_FOUND: {
      message: 'Acne location not found. <Ref: LE20>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE20',
    },
    LESION_NAME_ALREADY_EXISTS: {
      message: 'Lesion name already exists. <Ref: LE21>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE21',
    },
    LESION_NOT_FOUND: {
      message: 'Lesion not found. <Ref: LE22>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE22',
    },
    ACNE_LEVEL_NAME_ALREADY_EXISTS: {
      message: 'Acne level name already exists. <Ref: LE23>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE23',
    },
    ACNE_LEVEL_NOT_FOUND: {
      message: 'Acne level not found. <Ref: LE24>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE24',
    },
    ACNE_LEVEL_OVERLAPPING: {
      message: 'Acne level overlapping. <Ref: LE25>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'LE25',
    },
    READINESS_CRITERIA_NAME_ALREADY_EXISTS: {
      message: 'Readiness criteria name already exists. <Ref: LE26>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE26',
    },
    READINESS_CRITERIA_NOT_FOUND: {
      message: 'Readiness criteria not found. <Ref: LE27>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE27',
    },
    READINESS_LEVEL_NAME_ALREADY_EXISTS: {
      message: 'Readiness level name already exists. <Ref: LE28>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE28',
    },
    READINESS_LEVEL_SCORE_ALREADY_EXISTS: {
      message: 'Readiness level score already exists. <Ref: LE29>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE29',
    },
    READINESS_LEVEL_NOT_FOUND: {
      message: 'Readiness level not found. <Ref: LE30>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE30',
    },
    READINESS_STAGE_NAME_ALREADY_EXISTS: {
      message: 'Readiness stage name already exists. <Ref: LE31>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE31',
    },
    READINESS_STAGE_OVERLAPPING: {
      message: 'Readiness stage overlapping. <Ref: LE32>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'LE32',
    },
    READINESS_STAGE_INVALID_RANGE: {
      message: 'Readiness stage invalid score range. <Ref: LE33>',
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'LE33',
    },
    READINESS_STAGE_NOT_FOUND: {
      message: 'Readiness stage not found. <Ref: LE34>',
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'LE34',
    },
    ZALO_EXISTED: {
      message: 'This zalo already exists. <Ref: LE35>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE35',
    },
    FACEBOOK_EXISTED: {
      message: 'This facebook already exists. <Ref: LE36>',
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'LE36',
    },
  },
};
