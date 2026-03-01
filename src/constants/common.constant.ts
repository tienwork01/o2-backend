export const COMMON_CONSTANT = {
  ONE_MINUTE: 60000,
  ONE_DAY: 86400,
  DEFAULT_PAGE_SIZE: 10,
  DEFAULT_PAGE_SIZE_OF_NOTE: 5,
  DEFAULT_PAGE: 1,
  LOG_TIMESTAMP_FORMAT: 'YYYY-MM-DD HH:mm:ss',
  DISPLAY_DATE_FORMAT: 'DD-MM-YYYY',
  RADIX_BASE: 10,
  SALT_ROUND: 10,
  COOKIE_EXPIRES_IN: 604800000, // 7 days
  SKU_PREFIX: 'SP',
  EXPORT_REQUEST_CODE_PREFIX: 'EX',
  EXPORT_TRANSACTION_CODE_PREFIX: 'EXT',
  IMPORT_REQUEST_CODE_PREFIX: 'IM',
  IMPORT_TRANSACTION_CODE_PREFIX: 'IMT',
  WAREHOUSE_TRANSFER_CODE_PREFIX: 'WTS',
  ZONE_TRANSFER_CODE_PREFIX: 'ZST',
  PRESCRIPTION_CODE_PREFIX: 'PR',
  PURCHASING_ORDER_CODE_PREFIX: 'PO',
  PURCHASING_ORDER_RETURN_CODE_PREFIX: 'POR',
  SKU_LENGTH: 9,
  DEFAULT_LIMIT_RECORD: 10,
  PIN_LENGTH: 6,
  REPORT_STAFF_COMMISSION_BY_ORDER_LIMIT: 100,
  REPORT_STAFF_COMMISSION_BY_ORDER_GROUP_STAFF_LIMIT: 10,
  REPORT_PAYMENT_LIMIT: 100000,
  NEW_CUSTOMER_LIMIT: 10,
  NEW_REFER_CUSTOMER_LIMIT: 10,
  USED_VIP_SERVICE_CUSTOMER_LIMIT: 10,
  REPORT_CHECKUP_LIMIT: 10,
  REPORT_CLINIC_LIMIT: 100,
  REPORT_LIMIT: 100,
  DEFAULT_STREAMING_LIMIT: 1000,
  PRESCRIPTION_ITEMS_LIMIT: 10,
  BRANCH_NAME_PREFIX: 'Chi nhánh',
  PRICE_SUFFIX: 'VNĐ',
  EXPIRED_TOKEN_CARESOFT: 1, // 1 day
  MIN_SEARCH_LENGTH: 3,
  PROMOTION_CODE_PREFIX: 'KM',
  TOTAL_DOSE_EXPIRY_DAYS: 90,
  ZALO_STATE_PREFIX: 'ZL',
  VOUCHER_AMBASSADOR_EXPIRY_DAYS: 30,
  MAX_INT32: 2147483647,
};

export const ImportTypeNames = {
  FROM_SUPPLIER: 'Nhập hàng NCC',
  RETURNED_ORDER: 'Nhập hàng trả lại',
  OTHER: 'Khác',
  WAREHOUSE_TRANSFER: 'Chuyển hàng giữa các kho',
  ZONE_TRANSFER: 'Chuyển hàng giữa các khu vực',
};

export const ExportTypeNames = {
  SALES_ORDER: 'Xuất đơn bán',
  RETURN_TO_SUPPLIER: 'Xuất trả hàng NCC',
  DESTRUCTION: 'Xuất tiêu hủy',
  OTHER: 'Khác',
  SKIN_CARE: 'Xuất CSD',
  WAREHOUSE_TRANSFER: 'Chuyển hàng giữa các kho',
  ZONE_TRANSFER: 'Chuyển hàng giữa các khu vực',
};

export const ProductTypeNames = {
  PRODUCT: 'Vật lý',
  SERVICE: 'Dịch vụ',
  COMBO_PRODUCT: 'Combo vật lý',
  COMBO_SERVICE: 'Combo dịch vụ',
  NON_PHYSICAL: 'Phi vật lý',
};

export const AppointmentStatusNames = {
  NOT_ARRIVED: 'Chưa đến hẹn',
  ARRIVED: 'Đã đến',
  LATE: 'Trễ hẹn',
  CANCELED: 'Hủy hẹn',
};

export const ListNeededMaskFields = {
  COMPLETE: [
    'password',
    'otp',
    'otpExpiredAt',
    'appSecret',
  ],
  SEMI: ['customerPhone', 'creatorPhone'],
};

export const FieldLabels = {
  ACNE_CONDITION: 'Tình trạng mụn',
  DIAGNOSIS: 'Chẩn đoán',
  ADVICE: 'Lời dặn bác sĩ tới khách hàng',
  APPOINTMENT_DATE: 'Hẹn ngày tái khám',
  WEIGHT: 'Cân nặng (kg)',
};

export const REPORT_TYPES = {
  REPORT_TYPE_1: {
    code: 'REPORT_TYPE_1',
    name: 'Báo cáo loại 1',
  },
  REPORT_TYPE_2: {
    code: 'REPORT_TYPE_2',
    name: 'Báo cáo loại 2',
  },
  REPORT_TYPE_3: {
    code: 'REPORT_TYPE_3',
    name: 'Báo cáo loại 3',
  },
  REPORT_TYPE_4: {
    code: 'REPORT_TYPE_4',
    name: 'Báo cáo loại 4',
  },
  DETAIL_COMMISSION_SALE: {
    code: 'DETAIL_COMMISSION_SALE',
    name: 'Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của Sales, CSKH',
  },
  DETAIL_COMMISSION_PHARMACIST: {
    code: 'DETAIL_COMMISSION_PHARMACIST',
    name: 'Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của DSTV, DSPT',
  },
  COMMISSION_STAFF_BY_ORDER: {
    code: 'COMMISSION_STAFF_BY_ORDER',
    name: 'Chi tiết tiền thưởng của bác sĩ',
  },
  COMMISSION_STAFF_BY_ORDER_GROUP_STAFF: {
    code: 'COMMISSION_STAFF_BY_ORDER_GROUP_STAFF',
    name: 'Tổng tiền thưởng của bác sĩ nhóm theo bác sĩ',
  },
  COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT: {
    code: 'COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT',
    name: 'Tổng tiền thưởng của bác sĩ nhóm theo sản phẩm',
  },
  CLINIC_USAGE: {
    code: 'CLINIC_USAGE',
    name: 'Chi tiết hoa hồng của điều dưỡng',
  },
  STAFF_CLINIC_USAGE: {
    code: 'STAFF_CLINIC_USAGE',
    name: 'Tổng hoa hồng của điều dưỡng nhóm theo điều dưỡng',
  },
  TOTAL_COMMISSION_SALE: {
    code: 'TOTAL_COMMISSION_SALE',
    name: 'Tổng tiền thưởng hoa hồng của Sales, CSKH',
  },
  TOTAL_COMMISSION_PHARMACIST: {
    code: 'TOTAL_COMMISSION_PHARMACIST',
    name: 'Tổng tiền thưởng hoa hồng của DSTV, DSPT',
  },
};

export const VIP_SERVICE_TYPES = {
  VIP_SERVICE_TYPE_1: {
    code: 'VIP_SERVICE_TYPE_1',
    name: 'Laser / Lăn kim trị sẹo',
    highlight: true,
  },
  VIP_SERVICE_TYPE_2: {
    code: 'VIP_SERVICE_TYPE_2',
    name: 'Peel',
    highlight: false,
  },
  VIP_SERVICE_TYPE_3: {
    code: 'VIP_SERVICE_TYPE_3',
    name: 'IPL',
    highlight: false,
  },
  VIP_SERVICE_TYPE_4: {
    code: 'VIP_SERVICE_TYPE_4',
    name: 'Lăn kim nông',
    highlight: false,
  },
  VIP_SERVICE_TYPE_5: {
    code: 'VIP_SERVICE_TYPE_5',
    name: 'PRP',
    highlight: true,
  },
  VIP_SERVICE_TYPE_6: {
    code: 'VIP_SERVICE_TYPE_6',
    name: 'Laser/ lăn kim + PRP',
    highlight: true,
  },
  VIP_SERVICE_TYPE_7: {
    code: 'VIP_SERVICE_TYPE_7',
    name: 'DDM',
    highlight: true,
  },
};

export const TITLES = {
  SALES: 'Tele Sale',
  CUSTOMER_CARE: 'Chăm sóc khách hàng',
  PHARMACIST: 'Trưởng Dược sĩ tư vấn',
  PHARMACIST_SUB: 'Dược sĩ tư vấn',
  PHARMACIST_MED: 'Trưởng dược sĩ phát thuốc',
  PHARMACIST_MED_SUB: 'Dược sĩ phát thuốc',
  DOCTOR: 'Bác sĩ',
  NURSE: 'Điều dưỡng',
  NURSE_CHIEF: 'Trưởng điều dưỡng',
  SALES_PERSON: 'Nhân viên thanh toán',
  DOCTOR_CHIEF: 'Trưởng bác sĩ',
  SALES_ADMIN: 'Sale Admin',
};

export const NOTIFICATIONS = {
  REVIEW: 3,
  APPOINTMENT_DUE: 12,
  RE_EXAMINATION: 7,
  OTP: 8,
  APPOINTMENT_SMS: 6,
  APPOINTMENT_ZALO: 16,
};

export const HOTLINE = '19003147';

export const PRODUCT_GROUPS = {
  MEDICINE: 'Thuốc',
  SERVICE: 'Dịch vụ',
  OTHER: 'Khác',
  MEDICAL_SUPPLIES: 'VTYT',
};

export const REPURCHASE_THRESHOLDS = {
  MINIMUM_USAGE_RATIO: 0.8,
  MAXIMUM_USAGE_RATIO: 1.2,
};

export const PAYMENT_METHODS = {
  CASH: 'Tiền mặt',
  LOYALTY_POINT: 'Điểm tích lũy',
};

export const TIME_UNITS = [
  'DAY',
  'WEEK',
  'MONTH',
  'QUARTER',
  'YEAR',
];

export const WEEKDAY_NUMBER = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 0,
};

export const LOYALTY_POINT_TRANSACTION_TYPES = {
  earning: 'Tích điểm',
  consumption: 'Tiêu điểm',
  refund_earning: 'Hoàn tích điểm',
  refund_consumption: 'Hoàn tiêu điểm',
};

export const CALL_TASK_STATUS = {
  COMPLETE: 'Hoàn tất',
  INCOMPLETE: 'Chưa hoàn tất',
};

export const CALL_TYPE_MAPPING = {
  NEW_CUSTOMER_AFTER_1_DAY: 'KH MỚI sau 1 ngày',
  VIP_CUSTOMER_AFTER_2_DAYS: 'KH VIP sau 2 ngày',
  LATE_1_DAY: 'Có hẹn không đến',
  LATE_1_DAY_HAS_MEDICINE: 'Trễ hẹn 1 ngày - có thuốc',
  LATE_1_DAY_NO_MEDICINE: 'Trễ hẹn 1 ngày - không thuốc',
  NO_ANSWER_LATE_1_DAY_HAS_MEDICINE: 'KH không nghe máy của trễ hẹn 1 ngày - có thuốc',
  NO_ANSWER_LATE_1_DAY_NO_MEDICINE: 'KH không nghe máy của trễ hẹn 1 ngày - không thuốc',
  LATE_7_DAYS_HAS_MEDICINE: 'Trễ hẹn 7 ngày - có thuốc',
  LATE_14_DAYS_NO_MEDICINE: 'Trễ hẹn 14 ngày - không thuốc',
  LATE_1_MONTH_HAS_MEDICINE: 'Trễ hẹn 1 tháng - có thuốc',
  LATE_1_MONTH_NO_MEDICINE: 'Trễ hẹn 1 tháng - không thuốc',
  LATE_2_MONTHS_HAS_MEDICINE: 'Trễ hẹn 2 tháng - có thuốc',
  LATE_2_MONTHS_NO_MEDICINE: 'Trễ hẹn 2 tháng - không thuốc',
  FOLLOW_UP_REMINDER: 'Nhắc hẹn tái khám - có thuốc',
  FOLLOW_UP_REMINDER_NO_MEDICINE: 'Nhắc hẹn tái khám - không thuốc',
  SUPPORT: 'Hỗ trợ',
  NEW_CUSTOMER_TELESALES: 'Khách hàng mới nhận (Telesales)',
  NEW_CUSTOMER_NO_SHOW_TELESALES: 'Khách hàng mới không tới (Telesales)',
  NEW_CUSTOMER_CANCELLATION_TELESALES: 'Khách hàng mới hủy hẹn (Telesales)',
};

export const MOBILE_USERS_TITLE_NAME = {
  DOCTOR: 'DOCTOR',
  NURSE: 'NURSE',
};

export const UOM = {
  PILL: 'Viên',
};

export const TEST_BRANCH_IDS = [229];
export const TEST_WAREHOUSE_IDS = [230, 239];
export const TEST_NAME_REGEX = '%test%';
export const CONTACT_CHANNEL = {
  REFERRED_WITH_GIFT_AND_COMPANION: 'Được bạn giới thiệu (tặng phí khám 100k, đi chung)',
  ACCOMPANIED: 'Đi chung',
  REFERRED_WITH_GIFT_ALONE: 'Được bạn giới thiệu (tặng phí khám 100k, đi 1 mình)',
  REFERRED_SOLO: 'Được bạn giới thiệu',
  REFERRED_WITH_OLD: 'Đi chung (cũ + mới)',
  REFERRED_WITH_NEW: 'Đi chung (mới + mới)',
  APP_MOBILE: 'App Mobile',
};
export const UNKNOWN_CONTACT_CHANNEL_ID = 1;
export const UNKNOWN_COMPANY_SOURCE_ID = 47;

export const DEFAULT_CUSTOMER_GROUP_ID = 58;
export const STUDENT_CUSTOMER_GROUP_ID = 59;

export const DEFAULT_CUSTOMER_TIER_ID = 1;

// Request OTP
export const OTP_CODE_LENGTH = 4;
export const GMAIL_REDIRECT_URL = 'https://developers.google.com/oauthplayground';

export const MOBILE_RECENT_USERS_SIZE = 5;

const API_ZALO_OAUTH_BASE_URL = 'https://oauth.zaloapp.com/v4/oa';

const API_ZALO_BUSINESS_BASE_URL = 'https://business.openapi.zalo.me';

export const ENDPOINTS = {
  ACCESS_TOKEN_BY_ZALO_CODE: `${API_ZALO_OAUTH_BASE_URL}/access_token`,
  ACCESS_TOKEN_BY_REFRESH_TOKEN: `${API_ZALO_OAUTH_BASE_URL}/access_token`,
  SEND_ZNS: `${API_ZALO_BUSINESS_BASE_URL}/message/template`,
  ZALO_GET_OAUTH_CODE: `${API_ZALO_OAUTH_BASE_URL}/permission`,
};

// OTP OA Template IDs
export const ZNS_OTP_TEMPLATE_ID = '402429';
export const ZNS_APPOINTMENT_TEMPLATE_ID = '410510';
export const ZNS_APPOINTMENT_WITH_NURSE_TEMPLATE_ID = '480545';
export const ZNS_SIGNATURE_WARNING_TEMPLATE_ID = '465417';

// CARE OA Template IDs
export const ZNS_CARE_OTP_TEMPLATE_ID = '402429';
export const ZNS_CARE_APPOINTMENT_TEMPLATE_ID = '410510';
export const ZNS_CARE_APPOINTMENT_WITH_NURSE_TEMPLATE_ID = '480545';
export const ZNS_CARE_SIGNATURE_WARNING_TEMPLATE_ID = '465417';

export const ZNS_TRACKING_ID = 'o2skin-zns';

export const TEST_OTP_DEFAULT = '1234';
export const TEST_PHONE_WHITELIST = [
  '0123456789',
  '0987654321',
  '0338248401',
]; // Add your test phone numbers here

export const BOT_APPOINTMENT = {
  id: 200034,
  name: 'Bot lịch hẹn',
};

export const WAREHOUSE_ORDER_NAMES = [
  'Quận 3',
  'Online',
  'Bình Thạnh',
  'Thủ Đức',
  'Gò Vấp',
  'Cần Thơ',
  'Kho tổng',
  'Kho seeding',
  'test',
];

export const FORMS = {
  DOCTOR_FORM: 'Thông tin dành cho bác sĩ',
  APPOINTMENT_INFO: 'Thông tin tái khám',
  VITALS_FORM: 'Chỉ số sinh hiệu',
  OUTPATIENT_MEDICAL_EXAM_FORM: 'Khám bệnh',
  OUTPATIENT_MEDICAL_HISTORY_FORM: 'Hỏi bệnh',
  INFLUENCING_FACTORS_FORM: 'Yếu tố ảnh hưởng',
};

export const FIELDS = {
  DIAGNOSIS: 'Chẩn đoán',
  MAIN_SYMPTOM: 'Triệu chứng chính',
  RE_EXAMINATION_DATE: 'Hẹn ngày tái khám',
  PROGRESS: 'Tiến triển',
  STAGE: 'Giai đoạn',
  OTHER_INFO: 'Thông tin khác',
  ADVICE: 'Lời dặn bác sĩ tới khách hàng',
  ACNE_CONDITION: 'Tình trạng mụn',
  DOCTOR_NOTES: 'Lời dặn bác sĩ tới khách hàng',
  ADVICE_NURSE: 'Dặn dò điều dưỡng',
};

export const INTEGRATED_PRESCRIPTION_ENDPOINTS = {
  SIGN_IN_FOR_BRANCH: '/api/auth/dang-nhap-co-so-kham-chua-benh',
  ADD_DOCTOR: '/api/v1/them-bac-si',
  SIGN_IN_FOR_DOCTOR: '/api/auth/dang-nhap-bac-si',
  SEND_PRESCRIPTION: '/api/v1/gui-don-thuoc',
};

export const INTEGRATED_PRESCRIPTION_SEND_STATUS = {
  PENDING: 'Chưa gửi',
  SENT: 'Đã gửi',
  FAILED: 'Thất bại',
};

export const ELECTRONIC_INVOICE = {
  ORGANIZATION_UNIT_ID: 'fe916083-b939-11eb-b989-005056b219fb',
  INVOICE_TEMPLATE_ID: 'bb5ef225-6670-4e0e-b34d-971e61c8c115',
};

export const CREATOR = {
  MOBILE_APP: {
    id: 0,
    name: 'Mobile App',
    phone: '',
  },
};

export const DEFAULT_E_INVOICE_DELAY = 60; // in minutes

export const NEW_MEDICAL_EXAMINATION_BOOK_LOGIC_EFFECTIVE_DATE = '2025-10-01';

export const SERVER_TYPE = {
  MOBILE: 'MOBILE',
  WEB_APP: 'WEB_APP',
};

export const CHECKUP_FORM_FIELDS = {
  skinType: 'Loại da',
  sensitivity: 'Độ nhạy cảm',
  skinColor: 'Sắc tố da',
  corticoidSkinChange: 'Thể tai biến da do corticoid',
  corticoidExpression: 'Biểu hiện tai biến corticoid',
  acneCondition: 'Tình trạng mụn',
  scarCondition: 'Tình trạng sẹo',
  otherSkinConditions: 'Tình trạng da khác cần quan tâm',
  causeOfAcne: 'Các yếu tố gây mụn',
  products: 'Loại sản phẩm',
  orderOfDayCare: 'Thứ tự chăm sóc da ban ngày cần điều chỉnh',
  orderOfNightCare: 'Thứ tự chăm sóc da ban đêm cần điều chỉnh',
  parallelTreatment: 'Chỉ định: Điều trị song song',
  expectedTreatmentTime: 'Thời gian điều trị dự kiến',
  firstMonths: 'Trong số tháng đầu tiên',
  frequencyOfCheckupForFirstMonths: 'Tần suất tái khám',
  fromMonth: 'Từ tháng thứ',
  frequencyOfCheckupAfterFirstMonths: 'Tần suất tái khám',
  frequencyOfCheckupAfterSuccessTreatment: 'Tần suất tái khám sau khi điều trị thành công',
};

export const AMBASSADOR = {
  TOTAL_SERVICE_MINIMUM_AMOUNT_IN_ORDER: 300000,
  DISCOUNT_AMOUNT: 100000,
};

export const VOUCHER_BG_URL = 'https://upload.o2skin.asia/media/1753689489695-voucher-template.png';

export const PROMOTION_TYPE_NAMES = {
  ORDER: 'Giảm giá toàn đơn',
  AMBASSADOR: 'Giảm giá theo chương trình Đại sứ O2SKIN',
  CONVERTED_FROM_LOYALTY_POINTS: 'Giảm giá quy đổi từ điểm tích lũy cũ',
};

export const OTP_ENV = {
  PRODUCTION: 'PRODUCTION',
  NEW: 'NEW',
  BETA: 'BETA',
};

export const VISIT_TYPE_NAMES = {
  NEW: 'Khách mới',
  REVISIT: 'Khách tái khám',
  PROCEDURE: 'Khách thủ thuật',
};

export const NOTIFICATION_METHOD = {
  SMS: 'SMS',
  EMAIL: 'EMAIL',
  ZALO: 'ZALO',
  IN_APP: 'IN_APP',
  MOBILE: 'MOBILE',
}

export type NotificationMethod = (typeof NOTIFICATION_METHOD)[keyof typeof NOTIFICATION_METHOD];