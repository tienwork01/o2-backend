import { AuthServicePermission, AuthServicePermissionType } from '@n-constants/permissions/auth-service';
import { CategoryServicePermission, CategoryServicePermissionType } from '@n-constants/permissions/category-service';
import { CustomerServicePermission, CustomerServicePermissionType } from '@n-constants/permissions/customer-service';
import { ProductServicePermission, ProductServicePermissionType } from '@n-constants/permissions/product-service';
import { ScheduleServicePermission, ScheduleServicePermissionType } from '@n-constants/permissions/schedule-service';
import { WarehouseServicePermission, WarehouseServicePermissionType } from '@n-constants/permissions/warehouse-service';
import { CallServicePermission, CallServicePermissionType } from './permissions/call-service';
import { VisitServicePermission, VisitServicePermissionType } from './permissions/clinic-service';
import { ComplaintServicePermission, ComplaintServicePermissionType } from './permissions/complaint-service';
import { FormServicePermission, FormServicePermissionType } from './permissions/form-service';
import { NotificationServicePermission, NotificationServicePermissionType } from './permissions/notification-service';
import { OrderServicePermission, OrderServicePermissionType } from './permissions/order-service';
import PrintingPermission from './permissions/printing-service';
import { PromotionServicePermission, PromotionServicePermissionType } from './permissions/promotion-service';
import { ReportServicePermission, ReportServicePermissionType } from './permissions/report-service';
import { PurchasingServicePermissionType, PurchasingServicePermission } from './permissions/purchasing-service';
import { IntegrationServicePermission, IntegrationServicePermissionType } from './permissions/integration-service';
import { LeadServicePermission, LeadServicePermissionType } from './permissions/lead-service';

export const Permission = {
  ...AuthServicePermission,
  ...CustomerServicePermission,
  ...ScheduleServicePermission,
  ...CategoryServicePermission,
  ...ProductServicePermission,
  ...OrderServicePermission,
  ...WarehouseServicePermission,
  ...VisitServicePermission,
  ...FormServicePermission,
  ...CallServicePermission,
  ...ComplaintServicePermission,
  ...ReportServicePermission,
  ...NotificationServicePermission,
  ...PromotionServicePermission,
  ...PrintingPermission,
  ...PurchasingServicePermission,
  ...IntegrationServicePermission,
  ...LeadServicePermission,
};

export type PermissionType =
  | AuthServicePermissionType
  | CustomerServicePermissionType
  | ScheduleServicePermissionType
  | CategoryServicePermissionType
  | ProductServicePermissionType
  | OrderServicePermissionType
  | WarehouseServicePermissionType
  | VisitServicePermissionType
  | FormServicePermissionType
  | CallServicePermissionType
  | ComplaintServicePermissionType
  | ReportServicePermissionType
  | NotificationServicePermissionType
  | PromotionServicePermissionType
  | PrintingPermission
  | PurchasingServicePermissionType
  | IntegrationServicePermissionType
  | LeadServicePermissionType;
