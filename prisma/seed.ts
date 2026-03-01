// prisma/seed.ts
// import { faker } from "@faker-js/faker";
import { OptionType, PermissionNameType, Prisma, PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import './21_seed_permission_screen.ts';


// initialize Prisma Client
const prisma = new PrismaClient();

async function createDefaultUser() {
  const password = await bcrypt.hash("123456", 10);

  // create two dummy users
  const user1Exists = await prisma.authServiceUser.findFirst({ where: { phone: "0123456789" } });
  let user1;
  if (!user1Exists) {
    user1 = await prisma.authServiceUser.create({
      data: {
        platformId: 1,
        phone: "0123456789",
        name: "Admin",
        password,
      },
    })
  } else user1 = user1Exists;

  const user2Exists = await prisma.authServiceUser.findFirst({ where: { phone: "0987654321" } });
  let user2;
  if (!user2Exists) {
    user2 = await prisma.authServiceUser.create({
      data: {
        platformId: 1,
        phone: "0987654321",
        name: "Color Me",
        password,
      },
    });
  } else user2 = user2Exists;

  // Define roles
  const roles = ["ADMIN", "USER"];

  // Check and create roles
  for (const roleName of roles) {
    const roleExists = await prisma.authServiceRole.findFirst({
      where: { name: roleName },
    });

    if (!roleExists) {
      await prisma.authServiceRole.create({
        data: {
          platformId: 1,
          name: roleName,
          description: roleName,
        },
      });
    }
  }

  // Define role-user mappings
  const roleUsers = {
    ADMIN: [user1.id], // Assign user1 to ADMIN
    USER: [user2.id], // Assign user2 to USER
  };

  // Check and create role-user associations
  for (const [roleName, userIds] of Object.entries(roleUsers)) {
    const role = await prisma.authServiceRole.findFirst({
      where: { name: roleName },
    });

    if (!role) continue; // If role does not exist, skip

    for (const userId of userIds) {
      const user = await prisma.authServiceUser.findUnique({
        where: { id: userId },
      });

      if (!user) continue; // If user does not exist, skip

      // Check if role-user association already exists
      const existingAssociation = await prisma.authServiceUsersOnRoles.findUnique({
        where: {
          userId_roleId: {
            roleId: role.id,
            userId: user.id,
          },
        },
      });

      // If association does not exist, create new one
      if (!existingAssociation) {
        await prisma.authServiceUsersOnRoles.create({
          data: {
            platformId: 1,
            role: { connect: { id: role.id } },
            user: { connect: { id: user.id } },
          },
        });
      }
    }
  }

  console.log("Seeding default users completed.");
}

async function createPermissions() {
  // Define permissions
  const permissionNames = Object.values(PermissionNameType);
  const permissions = {
    GET_USER: { name: "Xem chi tiết một nhân viên", description: "Xem chi tiết một nhân viên" },
    GET_USERS: { name: "Xem danh sách nhân viên", description: "Xem danh sách nhân viên" },
    CREATE_USER: { name: "Tạo nhân viên mới", description: "Tạo nhân viên mới" },
    UPDATE_USER: { name: "Chỉnh sửa thông tin nhân viên", description: "Chỉnh sửa thông tin nhân viên" },
    DELETE_USER: { name: "Xoá nhân viên", description: "Xoá nhân viên" },
    EXPORT_USERS: { name: "Xuất danh sách nhân viên", description: "Xuất danh sách nhân viên" },
    GET_ROLE: { name: "Xem chi tiết một nhóm quyền", description: "Xem chi tiết một nhóm quyền" },
    GET_ROLES: { name: "Xem danh sách các nhóm quyền", description: "Xem danh sách các nhóm quyền" },
    CREATE_ROLE: { name: "Tạo nhóm quyền mới", description: "Tạo nhóm quyền mới" },
    UPDATE_ROLE: { name: "Chỉnh sửa nhóm quyền", description: "Chỉnh sửa nhóm quyền" },
    DELETE_ROLE: { name: "Xoá nhóm quyền", description: "Xoá nhóm quyền" },
    GET_CUSTOMERS: { name: "Xem danh sách khách hàng", description: "Xem danh sách khách hàng" },
    GET_CUSTOMER: { name: "Xem chi tiết một khách hàng", description: "Xem chi tiết một khách hàng" },
    CREATE_CUSTOMER: { name: "Tạo khách hàng mới", description: "Tạo khách hàng mới" },
    UPDATE_CUSTOMER: { name: "Chỉnh sửa khách hàng", description: "Chỉnh sửa khách hàng" },
    EXPORT_CUSTOMERS: { name: "Xuất danh sách khách hàng", description: "Xuất danh sách khách hàng" },
    FILTER_CUSTOMERS: { name: "Lọc khách hàng", description: "Lọc khách hàng" },
    CREATE_CUSTOMER_NOTE: { name: "Tạo ghi chú mới của khách hàng", description: "Tạo ghi chú mới của khách hàng" },
    UPDATE_CUSTOMER_NOTE: { name: "Chỉnh sửa ghi chú của khác hàng", description: "Chỉnh sửa ghi chú của khác hàng" },
    CREATE_CUSTOMER_TIER: { name: "Tạo hạng thẻ mới", description: "Tạo hạng thẻ mới" },
    UPDATE_CUSTOMER_TIER: { name: "Chỉnh sửa hạng thẻ", description: "Chỉnh sửa hạng thẻ" },
    GET_CUSTOMER_LOYALTY_POINT_TRANSACTIONS: { name: "Xem giao dịch điểm loyalty của khách hàng", description: "Xem giao dịch điểm loyalty của khách hàng" },
    GET_PERMISSIONS: { name: "Xem danh sách các quyền", description: "Xem danh sách các quyền" },
    CREATE_CATEGORY: { name: "Tạo danh mục mới", description: "Tạo danh mục mới" },
    GET_CATEGORIES: { name: "Xem danh sách các danh mục", description: "Xem danh sách các danh mục" },
    GET_CATEGORY: { name: "Xem chi tiết một danh mục", description: "Xem chi tiết một danh mục" },
    UPDATE_CATEGORY: { name: "Chỉnh sửa danh mục", description: "Chỉnh sửa danh mục" },
    GET_PLATFORM: { name: "Xem chi tiết công ty", description: "Xem chi tiết công ty" },
    UPDATE_PLATFORM: { name: "Chỉnh sửa công ty", description: "Chỉnh sửa công ty" },
    GET_WORK_SCHEDULES: { name: "Xem danh sách lịch làm việc", description: "Xem danh sách lịch làm việc" },
    TOGGLE_WORK_SCHEDULE: { name: "Tạo/ Huỷ lịch làm việc", description: "Tạo/ Huỷ lịch làm việc" },
    GET_WORK_SHIFTS: { name: "Xem danh sách khung giờ làm việc", description: "Xem danh sách khung giờ làm việc" },
    CREATE_WORK_SHIFT: { name: "Tạo khung giờ làm việc mới", description: "Tạo khung giờ làm việc mới" },
    UPDATE_WORK_SHIFT: { name: "Chỉnh sửa khung giờ làm việc", description: "Chỉnh sửa khung giờ làm việc" },
    GET_PRODUCTS: { name: "Xem danh sách sản phẩm", description: "Xem danh sách sản phẩm" },
    CREATE_PRODUCT: { name: "Tạo sản phẩm mới", description: "Tạo sản phẩm mới" },
    UPDATE_PRODUCT: { name: "Chỉnh sửa sản phẩm", description: "Chỉnh sửa sản phẩm" },
    EXPORT_PRODUCTS: { name: "Xuất danh sách sản phẩm", description: "Xuất danh sách sản phẩm" },
    CREATE_PRODUCT_CATEGORY: { name: "Tạo danh mục sản phẩm mới", description: "Tạo danh mục sản phẩm mới" },
    UPDATE_PRODUCT_CATEGORY: { name: "Chỉnh sửa danh mục sản phẩm", description: "Chỉnh sửa danh mục sản phẩm" },
    GET_PRODUCT_CATEGORIES: { name: "Xem danh sách các danh mục sản phẩm", description: "Xem danh sách các danh mục sản phẩm" },
    GET_APPOINTMENTS: { name: "Xem danh sách tất cả lịch hẹn", description: "Xem danh sách tất cả lịch hẹn" },
    GET_MY_APPOINTMENTS: { name: "Xem danh sách lịch hẹn của tôi", description: "Xem danh sách lịch hẹn của tôi" },
    GET_APPOINTMENT_SUMMARY: { name: "Xem báo cáo thống kê số lịch hẹn", description: "Xem báo cáo thống kê số lịch hẹn" },
    GET_APPOINTMENT: { name: "Xem chi tiết một lịch hẹn", description: "Xem chi tiết một lịch hẹn" },
    CREATE_APPOINTMENT: { name: "Tạo lịch hẹn mới", description: "Tạo lịch hẹn mới" },
    UPDATE_APPOINTMENT: { name: "Chỉnh sửa / Hủy lịch hẹn", description: "Chỉnh sửa / Hủy lịch hẹn" },
    GET_APPOINTMENT_SETTINGS: { name: "Xem danh sách chức danh được đặt hẹn", description: "Xem danh sách chức danh được đặt hẹn" },
    CREATE_APPOINTMENT_SETTING: { name: "Tạo chức danh được đặt hẹn", description: "Tạo chức danh được đặt hẹn" },
    UPDATE_APPOINTMENT_SETTING: { name: "Chỉnh sửa chức danh được đặt hẹn", description: "Chỉnh sửa chức danh được đặt hẹn" },
    GET_VAT: { name: "Xem danh sách thuế VAT", description: "Xem danh sách thuế VAT" },
    CREATE_VAT: { name: "Tạo thuế VAT mới", description: "Tạo thuế VAT mới" },
    UPDATE_VAT: { name: "Chỉnh sửa thuế VAT", description: "Chỉnh sửa thuế VAT" },
    GET_PRODUCT_PRICES: { name: "Xem danh sách giá bán", description: "Xem danh sách giá bán" },
    GET_PRODUCT_PRICE: { name: "Xem chi tiết một giá bán", description: "Xem chi tiết một giá bán" },
    CREATE_PRODUCT_PRICE: { name: "Tạo giá bán mới", description: "Tạo giá bán mới" },
    UPDATE_PRODUCT_PRICE: { name: "Bật/ Tắt trạng thái hoạt động của giá bán", description: "Bật/ Tắt trạng thái hoạt động của giá bán" },
    EXPORT_PRODUCT_PRICES: { name: "Xuất danh sách giá bán", description: "Xuất danh sách giá bán" },
    GET_COMMISSIONS: { name: "Xem danh sách hoa hồng", description: "Xem danh sách hoa hồng" },
    GET_COMMISSION: { name: "Xem chi tiết một hoa hồng", description: "Xem chi tiết một hoa hồng" },
    CREATE_COMMISSION: { name: "Tạo hoa hồng mới", description: "Tạo hoa hồng mới" },
    UPDATE_COMMISSION: { name: "Bật/ Tắt trạng thái hoạt động của hoa hồng", description: "Bật/ Tắt trạng thái hoạt động của hoa hồng" },
    EXPORT_COMMISSIONS: { name: "Xuất danh sách hoa hồng", description: "Xuất danh sách hoa hồng" },
    GET_COMMISSION_TYPES: { name: "Xem danh sách cách tính hoa hồng", description: "Xem danh sách cách tính hoa hồng" },
    GET_LOYALTY_POINTS: { name: "Xem danh sách điểm loyalty", description: "Xem danh sách điểm loyalty" },
    GET_LOYALTY_POINT: { name: "Xem chi tiết một điểm loyalty", description: "Xem chi tiết một điểm loyalty" },
    CREATE_LOYALTY_POINT: { name: "Tạo điểm loyalty mới", description: "Tạo điểm loyalty mới" },
    UPDATE_LOYALTY_POINT: { name: "Chỉnh sửa điểm loyalty", description: "Chỉnh sửa điểm loyalty" },
    GET_STATISTICS: { name: "Xem thống kê hệ thống", description: "Xem thống kê hệ thống" },
    VIEW_CUSTOMER_DEBT: { name: "Xem danh sách nợ của khách hàng", description: "Xem danh sách nợ của khách hàng" },
    VIEW_DEBT_PAYMENT_LOG: { name: "Xem danh sách lịch sử thanh toán nợ", description: "Xem danh sách lịch sử thanh toán nợ" },
    VIEW_CUSTOMER_TRANSACTION_LOG: { name: "Xem danh sách lịch sử giao dịch của khách hàng", description: "Xem danh sách lịch sử giao dịch của khách hàng" },
    VIEW_LOYALTY_POINT_LOG: { name: "Xem danh sách lịch sử điểm tích lũy của khách hàng", description: "Xem danh sách lịch sử điểm tích lũy của khách hàng" },
    GET_ORDERS: { name: "Xem danh sách đơn hàng", description: "Xem danh sách đơn hàng" },
    GET_ORDER: { name: "Xem chi tiết một đơn hàng", description: "Xem chi tiết một đơn hàng" },
    CREATE_ORDER: { name: "Tạo đơn hàng mới", description: "Tạo đơn hàng mới" },
    UPDATE_ORDER: { name: "Chỉnh sửa đơn hàng", description: "Chỉnh sửa đơn hàng" },
    EXPORT_ORDERS: { name: "Xuất danh sách đơn hàng", description: "Xuất danh sách đơn hàng" },
    GET_PRODUCT_STOCKS: { name: "Xem danh sách tồn kho", description: "Xem danh sách tồn kho" },
    EXPORT_PRODUCT_STOCKS: { name: "Xuất danh sách tồn kho", description: "Xuất danh sách tồn kho" },

    GET_QUEUES: { name: "Xem danh sách hàng chờ", description: "Xem danh sách hàng chờ" },
    GET_QUEUE: { name: "Xem chi tiết hàng chờ", description: "Xem chi tiết hàng chờ" },
    CREATE_QUEUE: { name: "Tạo hàng chờ", description: "Tạo hàng chờ" },
    UPDATE_QUEUE: { name: "Chỉnh sửa hàng chờ", description: "Chỉnh sửa hàng chờ" },
    GET_QUEUE_TYPES: { name: "Xem danh sách loại hàng chờ", description: "Xem danh sách loại hàng chờ" },
    GET_QUEUE_TYPE: { name: "Xem chi tiết loại hàng chờ", description: "Xem chi tiết loại hàng chờ" },
    CREATE_QUEUE_TYPES: { name: "Tạo loại hàng chờ", description: "Tạo loại hàng chờ" },
    UPDATE_QUEUE_TYPES: { name: "Chỉnh sửa loại hàng chờ", description: "Chỉnh sửa loại hàng chờ" },
    GET_PRIORITIZED_CHECKUP_COUNTS: { name: "Xem danh sách lượt khám ưu tiên", description: "Xem danh sách lượt khám ưu tiên" },
    GET_PRIORITIZED_CHECKUP_COUNT: { name: "Xem chi tiết lượt khám ưu tiên", description: "Xem chi tiết lượt khám ưu tiên" },
    CREATE_PRIORITIZED_CHECKUP_COUNT: { name: "Tạo lượt khám ưu tiên", description: "Tạo lượt khám ưu tiên" },
    UPDATE_PRIORITIZED_CHECKUP_COUNT: { name: "Chỉnh sửa lượt khám ưu tiên", description: "Chỉnh sửa lượt khám ưu tiên" },
    GET_APPOINTMENT_PRODUCT_SERVICE_SETTINGS: { name: "Xem danh sách loại dịch vụ được đặt hẹn", description: "Xem danh sách loại dịch vụ được đặt hẹn" },
    UPDATE_APPOINTMENT_PRODUCT_SERVICE_SETTING: { name: "Tạo loại dịch vụ được đặt hẹn", description: "Tạo loại dịch vụ được đặt hẹn" },
    CREATE_APPOINTMENT_PRODUCT_SERVICE_SETTING: { name: "Chỉnh sửa loại dịch vụ được đặt hẹn", description: "Chỉnh sửa loại dịch vụ được đặt hẹn" },
    CREATE_CALL_RESULT: { name: "Tạo kết quả cuộc gọi", description: "Tạo kết quả cuộc gọi" },
    UPDATE_CALL_RESULT: { name: "Chỉnh sửa kết quả cuộc gọi", description: "Chỉnh sửa kết quả cuộc gọi" },
    GET_CALL_RESULTS: { name: "Xem danh sách kết quả cuộc gọi", description: "Xem danh sách kết quả cuộc gọi" },
    CREATE_ASSIGNED_TITLE: { name: "Tạo chức danh được phân công", description: "Tạo chức danh được phân công" },
    UPDATE_ASSIGNED_TITLE: { name: "Chỉnh sửa chức danh được phân công", description: "Chỉnh sửa chức danh được phân công" },
    GET_ASSIGNED_TITLES: { name: "Xem danh sách chức danh được phân công", description: "Xem danh sách chức danh được phân công" },

    BFF_GET_MEDICAL_RECORDS: { name: "Xem hồ sơ bệnh án", description: "Xem hồ sơ bệnh án" },
    BFF_GET_CHECKUP_RESULTS: { name: "Xem phiếu kết quả khám", description: "Xem phiếu kết quả khám" },
    BFF_GET_INFORMATION_COLLECTIONS: { name: "Xem phiếu thu thập thông tin", description: "Xem phiếu thu thập thông tin" },
    BFF_GET_SERVICE_USAGES: { name: "Xem lượt sử dụng dịch vụ", description: "Xem lượt sử dụng dịch vụ" },

    BFF_GET_QUEUES: { name: "Truy cập màn Cài đặt hàng chờ", description: "Truy cập màn Cài đặt hàng chờ" },
    BFF_GET_QUEUE_TYPES: { name: "Truy cập màn Cài đặt loại hàng chờ", description: "Truy cập màn Cài đặt loại hàng chờ" },
    BFF_PRIORITIZED_CHECKUP_COUNTS: { name: "Truy cập màn Cài đặt lượt khám ưu tiên", description: "Truy cập màn Cài đặt lượt khám ưu tiên" },
    BFF_APPOINTMENT_PRODUCT_SERVICE_SETTINGS: { name: "Truy cập màn Loại dịch vụ được đặt hẹn", description: "Truy cập màn Loại dịch vụ được đặt hẹn" },
    BFF_APPOINTMENT_SETTINGS: { name: "Truy cập màn Chức danh được đặt hẹn", description: "Truy cập màn Chức danh được đặt hẹn" },
    BFF_PRODUCT_UNITS: { name: "Truy cập màn Cài đặt đơn vị tính", description: "Truy cập màn Cài đặt đơn vị tính" },
    BFF_PRODUCT_DOSAGE_UNITS: { name: "Truy cập màn Cài đặt đơn vị sử dụng", description: "Truy cập màn Cài đặt đơn vị sử dụng" },
    BFF_PRODUCT_BRANDS: { name: "Truy cập màn Cài đặt thương hiệu", description: "Truy cập màn Cài đặt thương hiệu" },
    BFF_PRODUCT_DISTRIBUTION_CHANNELS: { name: "Truy cập màn Cài đặt kênh phân phối", description: "Truy cập màn Cài đặt kênh phân phối" },
    BFF_PRODUCT_PATHOLOGIES: { name: "Truy cập màn Cài đặt bệnh", description: "Truy cập màn Cài đặt bệnh" },
    BFF_PRODUCT_BENEFITS: { name: "Truy cập màn Cài đặt lợi ích", description: "Truy cập màn Cài đặt lợi ích" },
    BFF_STOCK_ZONES: { name: "Truy cập màn Cài đặt khu vực kho", description: "Truy cập màn Cài đặt khu vực kho" },
    BFF_CALL_RESULTS: { name: "Truy cập màn Cài đặt kết quả cuộc gọi", description: "Truy cập màn Cài đặt kết quả cuộc gọi" },
    BFF_ASSIGNED_TITLES: { name: "Truy cập màn Cài đặt chức danh được phân công", description: "Truy cập màn Cài đặt chức danh được phân công" },
    BFF_WORK_SHIFTS: { name: "Truy cập màn Cài đặt khung giờ làm việc", description: "Truy cập màn Cài đặt khung giờ làm việc" },
    BFF_CREATE_ORDER_IN_MY_QUEUE: { name: "Tạo đơn bán hàng tại màn hình hàng chờ của tôi", description: "Tạo đơn bán hàng tại màn hình hàng chờ của tôi" },
    BFF_GET_PRODUCTS: { name: "Truy cập màn Danh sách sản phẩm", description: "Truy cập màn Danh sách sản phẩm" },
    BFF_GET_PRODUCT_CATEGORIES: { name: "Truy cập màn Danh mục sản phẩm", description: "Truy cập màn Danh mục sản phẩm" },
    BFF_GET_PRODUCT_COMMISSIONS: { name: "Truy cập màn Thiết lập hoa hồng", description: "Truy cập màn Thiết lập hoa hồng" },
    BFF_GET_PRODUCT_LOYALTY_POINTS: { name: "Truy cập màn Thiết lập tích điểm loyalty", description: "Truy cập màn Thiết lập tích điểm loyalty" },
    BFF_GET_PRODUCT_PRICES: { name: "Truy cập màn Thiết lập giá bán", description: "Truy cập màn Thiết lập giá bán" },
    BFF_GET_COORDINATIONS: { name: "Truy cập màn Điều phối", description: "Truy cập màn Điều phối" },
    BFF_GET_MY_QUEUE: { name: "Truy cập màn Hàng chờ của tôi", description: "Truy cập màn Hàng chờ của tôi" },
    BFF_GET_LIST_VISITS: { name: "Truy cập màn danh sách lượt đến", description: "Truy cập màn danh sách lượt đến" },
    BFF_GET_APPOINTMENTS: { name: "Truy cập màn Lịch hẹn", description: "Truy cập màn Lịch hẹn" },
    BFF_GET_CALL_LOGS: { name: "Truy cập màn Lịch sử cuộc gọi", description: "Truy cập màn Lịch sử cuộc gọi" },
    BFF_GET_CALL_TASKS: { name: "Truy cập màn Cuộc gọi cần thực hiện", description: "Truy cập màn Cuộc gọi cần thực hiện" },
    // BFF_PRODUCT_SUPPLIERS: { name: "Truy cập màn Cài đặt nhà cung cấp", description: "Truy cập màn Cài đặt nhà cung cấp" },
    // BFF_GET_COMPLAINTS: { name: "", description: "" },
    // BFF_GET_USERS: { name: "", description: "" },
    // BFF_GET_ROLES: { name: "", description: "" },
    // BFF_GET_PERMISSIONS: { name: "", description: "" },
    // BFF_GET_CUSTOMERS: { name: "", description: "" },
    // BFF_GET_CUSTOMER_LOYALTY_TRANSACTIONS: { name: "", description: "" },
    // BFF_GET_PRODUCTS: { name: "", description: "" },
    // BFF_GET_PRODUCT_CATEGORIES: { name: "", description: "" },
    // BFF_GET_PRODUCT_COMMISSIONS: { name: "", description: "" },
    // BFF_GET_PRODUCT_LOYALTY_POINTS: { name: "", description: "" },
    // BFF_GET_PRODUCT_PRICES
    // BFF_GET_ORDERS
    // BFF_GET_ORDER_RETURNS
    BFF_GET_INVENTORY: { name: "Truy cập màn Tồn kho", description: "Truy cập màn Tồn kho" },
    BFF_GET_BARCODES: { name: "Truy cập màn Mã vạch", description: "Truy cập màn Mã vạch" },
    BFF_GET_EXPORT_REQUESTS: { name: "Truy cập màn Yêu cầu xuất kho", description: "Truy cập màn Yêu cầu xuất kho" },
    BFF_GET_IMPORT_REQUESTS: { name: "Truy cập màn Yêu cầu nhập kho", description: "Truy cập màn Yêu cầu nhập kho" },
    BFF_GET_EXPORT_TRANSACTIONS: { name: "Truy cập màn Xác nhận xuất kho", description: "Truy cập màn Xác nhận xuất kho" },
    BFF_GET_IMPORT_TRANSACTIONS: { name: "Truy cập màn Xác nhận nhập kho", description: "Truy cập màn Xác nhận nhập kho" },
    BFF_GET_WAREHOUSE_TRANSFERS: { name: "Truy cập màn Chuyển hàng giữa các kho", description: "Truy cập màn Chuyển hàng giữa các kho" },
    BFF_GET_ZONE_TRANSFERS: { name: "Truy cập màn Chuyển hàng giữa các khu vực", description: "Truy cập màn Chuyển hàng giữa các khu vực" },
    BFF_GET_SETTINGS: { name: "Truy cập màn Cài đặt", description: "Truy cập màn Cài đặt" },
    BFF_GET_WORK_SCHEDULES: { name: "Truy cập màn Lịch làm việc", description: "Truy cập màn Lịch làm việc" },
    BFF_CUSTOMER_GROUPS: { name: "Truy cập màn Cài đặt nhóm khách hàng", description: "Truy cập màn Cài đặt nhóm khách hàng" },
    BFF_CUSTOMER_TIERS: { name: "Truy cập màn Cài đặt hạng thẻ", description: "Truy cập màn Cài đặt hạng thẻ" },
    BFF_GET_MY_REPORT: { name: "Truy cập màn Hoa hồng của tôi", description: "Truy cập màn Hoa hồng của tôi" },
    BFF_GET_ADMIN_REPORTS: { name: "Truy cập màn Báo cáo quản trị", description: "Truy cập màn Báo cáo quản trị" },
    // BFF_GET_REVIEWS
    // BFF_GET_REPORTS

    EXPORT_APPOINTMENT_REPORT: { name: "Báo cáo thống kê số lịch hẹn", description: "Báo cáo thống kê số lịch hẹn" },
    EXPORT_REVENUE_MEDICINE_REPORT: { name: "Doanh thu theo danh mục thuốc", description: "Doanh thu theo danh mục thuốc" },
    EXPORT_REVENUE_ORDER_REPORT: { name: "Doanh thu theo đơn hàng", description: "Doanh thu theo đơn hàng" },
    EXPORT_REVENUE_ORDER_BOTH_TYPES_REPORT: { name: "Doanh thu theo cả đơn bán hàng và trả hàng", description: "Doanh thu theo cả đơn bán hàng và trả hàng" },
    EXPORT_REVENUE_PAYMENT_REPORT: { name: "Doanh thu theo hình thức thanh toán", description: "Doanh thu theo hình thức thanh toán" },
    EXPORT_REVENUE_PRODUCT_REPORT: { name: "Doanh thu theo sản phẩm", description: "Doanh thu theo sản phẩm" },
    EXPORT_NEW_CUSTOMER_REPORT: { name: "Danh sách khách hàng mới", description: "Danh sách khách hàng mới" },
    EXPORT_NEW_LEAD_REPORT: { name: "Danh sách lead mới", description: "Danh sách lead mới" },
    EXPORT_NEW_REFER_CUSTOMER_REPORT: { name: "Danh sách khách hàng mới được giới thiệu", description: "Danh sách khách hàng mới được giới thiệu" },
    EXPORT_CUSTOMER_CHANNEL_REPORT: { name: "Danh sách khách hàng theo kênh", description: "Danh sách khách hàng theo kênh" },
    EXPORT_USED_VIP_SERVICE_CUSTOMER_REPORT: { name: "Danh sách khách hàng sử dụng dịch vụ VIP", description: "Danh sách khách hàng sử dụng dịch vụ VIP" },
    EXPORT_SERVED_STAFF_REPORT: { name: "Thống kê toàn bộ nhân viên phục vụ khách hàng", description: "Thống kê toàn bộ nhân viên phục vụ khách hàng" },
    EXPORT_CUSTOMER_PER_STAFF_REPORT: { name: "Thống kê số khách theo nhân viên phụ trách", description: "Thống kê số khách theo nhân viên phụ trách" },
    EXPORT_ORDERS_BY_BRANCH_FOR_ASSIGNED_STAFF_REPORT: { name: "Thống kê số đơn hàng theo nhân viên phụ trách", description: "Thống kê số đơn hàng theo nhân viên phụ trách" },
    EXPORT_OUTPATIENT_MEDICAL_RECORD_REPORT: { name: "Thống kê bệnh án ngoại trú", description: "Thống kê bệnh án ngoại trú" },
    EXPORT_CHECKUP_BOOK_REPORT: { name: "Thống kê sổ khám bệnh", description: "Thống kê sổ khám bệnh" },
    EXPORT_STAFF_COMMISION_ORDER_GROUP_PRODUCT_REPORT: { name: "Tổng hoa hồng của bác sĩ theo tổng theo sản phẩm", description: "Tổng hoa hồng của bác sĩ theo tổng theo sản phẩm" },
    EXPORT_STAFF_COMMISION_ORDER_GROUP_STAFF_REPORT: { name: "Tổng tiền thưởng của bác sĩ", description: "Tổng tiền thưởng của bác sĩ" },
    EXPORT_STAFF_COMMISION_ORDER_REPORT: { name: "Chi tiết tiền thưởng của bác sĩ", description: "Chi tiết tiền thưởng của bác sĩ" },
    EXPORT_MISA_REPORT: { name: "Doanh thu theo Misa", description: "Doanh thu theo Misa" },
    EXPORT_MISA_1_REPORT: { name: "Doanh thu theo Misa 1", description: "Doanh thu theo Misa 1" },
    EXPORT_MISA_2_REPORT: { name: "Doanh thu theo Misa 2", description: "Doanh thu theo Misa 2" },
    EXPORT_KIOSK_VIET_EXPORT_REPORT: { name: "Thống kê xuất bán Kiot Viet", description: "Thống kê xuất bán Kiot Viet" },
    EXPORT_KIOSK_VIET_NEW_CUSTOMERS_REPORT: { name: "Thống kê khách mới Kiot Viet", description: "Thống kê khách mới Kiot Viet" },
    EXPORT_KIOSK_VIET_STOCKS_REPORT: { name: "Thống kê tồn kho Kiot Viet", description: "Thống kê tồn kho Kiot Viet" },
    EXPORT_FIRST_VIP_PURCHASE_GROUP_REPORT: { name: "Thưởng KH mua Dịch vụ VIP lần đầu hóa đơn 2+", description: "Thưởng KH mua Dịch vụ VIP lần đầu hóa đơn 2+" },
    EXPORT_FIRST_ORDER_COMMISSIONS_REPORT: { name: "Hoa hồng đơn hàng đầu tiên", description: "Hoa hồng đơn hàng đầu tiên" },
    EXPORT_GENERAL_PHARMACIST_REPORT: { name: "Tổng tiền thưởng của dược sĩ", description: "Tổng tiền thưởng của dược sĩ" },
    EXPORT_GENERAL_SALE_REPORT: { name: "Tổng tiền thưởng của Sale - CSKH", description: "Tổng tiền thưởng của Sale - CSKH" },
    EXPORT_CLINIC_USAGE_REPORT: { name: "Chi tiết tiền thưởng của điều dưỡng", description: "Chi tiết tiền thưởng của điều dưỡng" },
    EXPORT_STAFF_CLINIC_USAGE_REPORT: { name: "Tổng tiền thưởng của điều dưỡng", description: "Tổng tiền thưởng của điều dưỡng" },
    EXPORT_COMMISSION_REVENUE_NURSE_REPORT: { name: "Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của DSTV,DSDP", description: "Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của DSTV,DSDP" },
    EXPORT_COMMISSION_REVENUE_SALE_REPORT: { name: "Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của Sales,CSKH", description: "Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của Sales,CSKH" },
    EXPORT_REPEATE_VIP_PURCHASE_GROUP_REPORT: { name: "Thưởng KH mua Dịch vụ VIP lần hai trở đi hóa đơn 2+", description: "Thưởng KH mua Dịch vụ VIP lần hai trở đi hóa đơn 2+" },
    EXPORT_CUSTOMER_BY_STAFF_ASSIGNMENT_REPORT: { name: "Thống kê khách hàng theo nhân viên phụ trách", description: "Thống kê khách hàng theo nhân viên phụ trách" },
    EXPORT_PRESCRIPTION_REPORT: { name: "Thống kê theo danh mục thuốc", description: "Thống kê theo danh mục thuốc" },
    EXPORT_NEWLY_REFERRED_CUSTOMER_REPORT: { name: "Thống kê toàn bộ nhân viên phục vụ khách hàng", description: "Thống kê toàn bộ nhân viên phục vụ khách hàng" },
    EXPORT_CHECKUP_REPORT: { name: "Thống kê sổ khám bệnh", description: "Thống kê sổ khám bệnh" },
    EXPORT_ARRIVAL_REPORT: { name: "Thống kê khách hàng tới theo khung giờ", description: "Thống kê khách hàng tới theo khung giờ" },
    CREATE_VISIT_NOTE: { name: "Tạo ghi chú cho lượt đến", description: "Tạo ghi chú cho lượt đến" },
    UPDATE_VISIT_NOTE: { name: "Chỉnh sửa ghi chú cho lượt đến", description: "Chỉnh sửa ghi chú cho lượt đến" },
    GET_VISIT_NOTES: { name: "Xem danh sách ghi chú cho lượt đến", description: "Xem danh sách ghi chú cho lượt đến" },
    DELETE_VISIT_NOTE: { name: "Xóa ghi chú cho lượt đến", description: "Xóa ghi chú cho lượt đến" },
    BFF_GET_ALL_VISIT_NOTES: { name: "Xem danh sách tất cả ghi chú cho lượt đến", description: "Xem danh sách tất cả ghi chú cho lượt đến" },
    BFF_GET_MY_VISIT_NOTES: { name: "Xem danh sách ghi chú cho lượt đến của tôi", description: "Xem danh sách ghi chú cho lượt đến của tôi" },
    DELETE_SERVICE_IN_SERVICE_WALLET: { name: "Xóa dịch vụ trong ví dịch vụ", description: "Xóa dịch vụ trong ví dịch vụ" },
    GET_PROMOTIONS: { name: "Xem danh sách khuyến mãi", description: "Xem danh sách khuyến mãi" },
    GET_PROMOTION: { name: "Xem chi tiết khuyến mãi", description: "Xem chi tiết khuyến mãi" },
    CREATE_PROMOTION: { name: "Tạo khuyến mãi", description: "Tạo khuyến mãi" },
    UPDATE_PROMOTION: { name: "Chỉnh sửa khuyến mãi", description: "Chỉnh sửa khuyến mãi" },
    BFF_GET_PROMOTIONS: { name: "Xem danh sách khuyến mãi", description: "Xem danh sách khuyến mãi" },
    CREATE_ORDER_WITH_PROMOTION: { name: "Tạo đơn hàng với khuyến mãi", description: "Tạo đơn hàng với khuyến mãi" },

    VIEW_ALL_STAFF_REPORTS: { name: "Hoa hồng của tôi", description: "Xem hoa hồng của nhân viên" },
    VIEW_CLINIC_USAGE_REPORT: { name: "Xem báo cáo Chi tiết hoa hồng của điều dưỡng", description: "Xem báo cáo Chi tiết tiền thưởng của điều dưỡng" },
    VIEW_STAFF_CLINIC_USAGE_REPORT: { name: "Xem báo cáo Tổng hoa hồng của điều dưỡng", description: "Xem báo cáo Tổng tiền thưởng của điều dưỡng" },
    VIEW_STAFF_COMMISSION_ORDER_GROUP_PRODUCT_REPORT: { name: "Xem báo cáo Tổng hoa hồng của điều dưỡng", description: "Xem báo cáo Tổng tiền thưởng của điều dưỡng" },
    VIEW_STAFF_COMMISSION_ORDER_GROUP_STAFF_REPORT: { name: "Xem báo cáo Tổng hoa hồng của bác sĩ", description: "Xem báo cáo Tổng tiền thưởng của bác sĩ" },
    VIEW_STAFF_COMMISSION_ORDER_REPORT: { name: "Xem báo cáo Chi tiết của bác sĩ", description: "Xem báo cáo Chi tiết tiền thưởng của bác sĩ" },
    VIEW_FIRST_ORDER_COMMISSIONS_REPORT: { name: "Xem báo cáo Hoa hồng đơn đầu tiên", description: "Xem báo cáo Hoa hồng đơn đầu tiên" },
    VIEW_FIRST_VIP_PURCHASE_GROUP_REPORT: { name: "Xem báo cáo Thưởng KH mua Dịch vụ VIP lần đầu hoá đơn 2+", description: "Xem báo cáo Thưởng KH mua Dịch vụ VIP lần đầu hoá đơn 2+" },
    VIEW_REPEAT_VIP_PURCHASE_GROUP_REPORT: { name: "Xem báo cáo Thưởng KH mua Dịch vụ VIP lần 2 trở đi hoá đơn 2+", description: "Xem báo cáo Thưởng KH mua Dịch vụ VIP lần 2 trở đi hoá đơn 2+" },
    VIEW_GENERAL_PHARMACIST_REPORT: { name: "Xem báo cáo Tổng tiền thưởng hoa hồng của DSTV, DSPT", description: "Xem báo cáo Tổng tiền thưởng hoa hồng của DSTV, DSPT" },
    VIEW_GENERAL_SALE_REPORT: { name: "Xem báo cáo Tổng tiền thưởng của Sale/CSKH", description: "Xem báo cáo Tổng tiền thưởng của Sale/CSKH" },
    VIEW_COMMISSION_REVENUE_SALE_REPORT: { name: "Xem báo cáo Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của Sale - CSKH", description: "Xem báo cáo Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của Sale - CSKH" },
    VIEW_COMMISSION_REVENUE_NURSE_REPORT: { name: "Xem báo cáo Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của DSTV/DSPT", description: "Xem báo cáo Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của DSTV/DSPT" },
    GET_DOCTOR_ADVICES: { name: "Xem danh sách lời dặn bác sĩ", description: "Xem danh sách lời dặn bác sĩ" },
    GET_DOCTOR_ADVICE: { name: "Xem chi tiết lời dặn bác sĩ", description: "Xem chi tiết lời dặn bác sĩ" },
    CREATE_DOCTOR_ADVICE: { name: "Tạo lời dặn bác sĩ", description: "Tạo lời dặn bác sĩ" },
    UPDATE_DOCTOR_ADVICE: { name: "Chỉnh sửa lời dặn bác sĩ", description: "Chỉnh sửa lời dặn bác sĩ" },
    EXPORT_CALL_LOGS: { name: "Xuất danh sách lịch sử cuộc gọi", description: "Xuất danh sách lịch sử cuộc gọi" },
    EXPORT_CALL_TASKS: { name: "Xuất danh sách cuộc gọi cần thực hiện", description: "Xuất danh sách cuộc gọi cần thực hiện" },
    BFF_GET_ALL_APPOINTMENT: { name: "Truy cập tab Tất cả lịch hẹn", description: "Truy cập tab Tất cả lịch hẹn" },
    BFF_GET_MY_APPOINTMENT: { name: "Truy cập tab Lịch hẹn của tôi", description: "Truy cập tab Lịch hẹn của tôi" },

    VIEW_CUSTOMER_LATE_ARRIVAL_REPORT: { name: "Xem báo cáo Khách hàng trễ hẹn", description: "Xem báo cáo Khách hàng trễ hẹn" },
    EXPORT_CUSTOMER_LATE_ARRIVAL_REPORT: { name: "Xuất báo cáo Khách hàng trễ hẹn", description: "Xuất báo cáo Khách hàng trễ hẹn" },

    UPDATE_CUSTOMER_ATTRITION_REASON: { name: "Chỉnh sửa lý do rời bỏ", description: "Chỉnh sửa lý do rời bỏ" },
    UPDATE_CUSTOMER_ATTRITION_BASIS: { name: "Chỉnh sửa cơ sở xác định lý do rời bỏ", description: "Chỉnh sửa cơ sở xác định lý do rời bỏ" },

    GET_CALL_NOTES: { name: "Xem danh sách ghi chú cuộc gọi", description: "Xem danh sách ghi chú cuộc gọi" },
    GET_CALL_NOTE: { name: "Xem chi tiết ghi chú cuộc gọi", description: "Xem chi tiết ghi chú cuộc gọi" },
    CREATE_CALL_NOTE: { name: "Tạo ghi chú cuộc gọi", description: "Tạo ghi chú cuộc gọi" },
    UPDATE_CALL_NOTE: { name: "Chỉnh sửa ghi chú cuộc gọi", description: "Chỉnh sửa ghi chú cuộc gọi" },

    SEND_SMS: { name: "Gửi SMS", description: "Gửi SMS" },
    BFF_GET_SUPPLIERS: { name: "Truy cập màn Nhà cung cấp", description: "Truy cập màn Nhà cung cấp" },
    BFF_GET_PURCHASING_PRICES: { name: "Truy cập màn Quản lí giá mua", description: "Truy cập màn Quản lí giá mua" },
    BFF_GET_PURCHASING_ORDERS: { name: "Truy cập màn Đơn mua hàng NCC", description: "Truy cập màn Đơn mua hàng nhà cung cấp" },
    BFF_GET_PURCHASING_ORDER_RETURNS: { name: "Truy cập màn Đơn trả hàng NCC", description: "Truy cập màn Đơn trả hàng nhà cung cấp" },
    BFF_GET_STOCK_LIMITS: { name: "Truy cập màn Hạn mức tồn kho", description: "Truy cập màn Hạn mức tồn kho" },

    GET_SUPPLIERS: { name: "Xem danh sách nhà cung cấp", description: "Xem danh sách nhà cung cấp" },
    GET_SUPPLIER: { name: "Xem chi tiết nhà cung cấp", description: "Xem chi tiết nhà cung cấp" },
    CREATE_SUPPLIER: { name: "Tạo nhà cung cấp", description: "Tạo nhà cung cấp" },
    UPDATE_SUPPLIER: { name: "Chỉnh sửa nhà cung cấp", description: "Chỉnh sửa nhà cung cấp" },
    GET_PURCHASING_PRICES: { name: "Xem danh sách giá mua", description: "Xem danh sách giá mua" },
    EXPORT_PURCHASING_PRICES: { name: "Tải xuống danh sách giá mua", description: "Tải xuống danh sách giá mua" },
    GET_PURCHASING_PRICE: { name: "Xem chi tiết giá mua", description: "Xem chi tiết giá mua" },
    CREATE_PURCHASING_PRICE: { name: "Tạo giá mua", description: "Tạo giá mua" },
    UPDATE_PURCHASING_PRICE: { name: "Chỉnh sửa giá mua", description: "Chỉnh sửa giá mua" },
    GET_STOCK_LIMITS: { name: "Xem danh sách giới hạn tồn kho", description: "Xem danh sách giới hạn tồn kho" },
    GET_PURCHASING_ORDERS: { name: "Xem danh sách đơn mua/trả hàng NCC", description: "Xem danh sách đơn mua/trả hàng NCC" },
    GET_PURCHASING_ORDER: { name: "Xem chi tiết đơn mua/trả hàng NCC", description: "Xem chi tiết đơn mua/trả hàng NCC" },
    CREATE_PURCHASING_ORDER: { name: "Tạo đơn mua/trả hàng NCC", description: "Tạo đơn mua/trả hàng NCC" },
    UPDATE_PURCHASING_ORDER: { name: "Chỉnh sửa đơn mua/trả hàng NCC", description: "Chỉnh sửa đơn mua/trả hàng NCC" },
    EXPORT_PURCHASING_ORDERS: { name: "Xuất danh sách đơn mua/trả hàng NCC", description: "Xuất danh sách đơn mua/trả hàng NCC" },
    GET_PURCHASING_CONFIGURATIONS: { name: "Xem cấu hình hạn mức tồn kho", description: "Xem cấu hình hạn mức tồn kho" },
    UPDATE_PURCHASING_CONFIGURATION: { name: "Chỉnh sửa cấu hình hạn mức tồn kho", description: "Chỉnh sửa cấu hình hạn mức tồn kho" },
    BFF_PRODUCT_ACTIVE_INGREDIENTS: { name: "Truy cập màn Quản lí thành phần hoạt chất", description: "Truy cập màn Quản lí thành phần hoạt chất" },
    UPDATE_SERVICE_USAGE_CREATOR: { name: "Chỉnh sửa nhân viên thực hiện dịch vụ", description: "Chỉnh sửa nhân viên thực hiện dịch vụ" },
    COMPLETE_VISIT: { name: "Kết thúc lượt đến", description: "Kết thúc lượt đến" },
    REMOVE_ADDITIONAL_TAG: { name: "Xoá tag Mua thêm", description: "Xoá tag Mua thêm" },
    GET_TREATMENT_DOSES: { name: "Xem tổng liều", description: "Xem tổng liều" },
    CREATE_TREATMENT_DOSE: { name: "Tạo tổng liều", description: "Tạo tổng liều" },
    UPDATE_TREATMENT_DOSE: { name: "Chỉnh sửa tổng liều", description: "Chỉnh sửa tổng liều" },
    GET_TREATMENT_DOSE_LOGS: { name: "Xem lịch sử điều chỉnh tổng liều", description: "Xem lịch sử điều chỉnh tổng liều" },
    RECEIVE_CALL: { name: "Nhận cuộc gọi đến", description: "Nhận cuộc gọi đến" },
    BFF_GET_SLOT_SETTINGS: { name: "Truy cập màn Cài đặt suất hẹn", description: "Truy cập màn Cài đặt suất hẹn" },
    UPDATE_CUSTOMER_CREATOR: {
      name: "Cập nhật người tạo khách hàng", description: "Cập nhật người tạo khách hàng"
    },
    BFF_GET_REVIEWS: { name: "Truy cập màn Đánh giá", description: "Truy cập màn Đánh giá" },
    BFF_GET_REPORTS: { name: "Truy cập màn Báo cáo", description: "Truy cập màn Báo cáo" },
    BFF_GET_ORDERS: {
      name: "Truy cập màn Đơn bán hàng", description: "Truy cập màn Đơn bán hàng"
    },
    BFF_GET_ORDER_RETURNS: { name: "Truy cập màn Đơn trả hàng", description: "Truy cập màn Đơn trả hàng" },
    BFF_GET_ALL_REVIEWS: { name: "Xem tất cả đánh giá", description: "Xem tất cả đánh giá" },
    BFF_GET_MY_REVIEWS: { name: "Xem đánh giá của tôi", description: "Xem đánh giá của tôi" },

    BFF_VIEW_OUTPATIENT_MEDICAL_RECORD: { name: "Xem bệnh án ngoại trú", description: "Xem bệnh án ngoại trú" },
    GET_VISIT_SUMMARY: { name: "Xem tổng hợp lượt đến", description: "Xem tổng hợp lượt đến" },

    VIEW_ALL_REPORT_METABASE: { name: "Xem tất cả báo cáo Metabase", description: "Xem tất cả báo cáo Metabase" },
    UPDATE_REPORT_METABASE: { name: "Cập nhật báo cáo Metabase", description: "Cập nhật báo cáo Metabase" },

    BFF_GET_REPORT_METABASE: { name: "Truy cập màn Báo cáo Metabase", description: "Truy cập màn Báo cáo Metabase" },
    GET_REPORT_METABASE: { name: "Xem báo cáo Metabase", description: "Xem báo cáo Metabase" },
    GET_ONE_REPORT_METABASE: { name: "Xem chi tiết báo cáo Metabase", description: "Xem chi tiết báo cáo Metabase" },

    BFF_GET_INTEGRATED_PRESCRIPTIONS: { name: "Truy cập màn Tích hợp toa thuốc điện tử", description: "Truy cập màn Tích hợp toa thuốc điện tử" },
    GET_ALL_INTEGRATED_PRESCRIPTIONS: { name: "Xem tất cả toa thuốc điện tử", description: "Xem tất cả toa thuốc điện tử" },
    GET_INTEGRATED_PRESCRIPTION: { name: "Xem toa thuốc điện tử", description: "Xem toa thuốc điện tử" },
    GET_INTEGRATED_PRESCRIPTIONS: { name: "Xem danh sách toa thuốc điện tử", description: "Xem danh sách toa thuốc điện tử" },
    SEND_INTEGRATED_PRESCRIPTION: { name: "Gửi toa thuốc điện tử", description: "Gửi toa thuốc điện tử" },
    EXPORT_INTEGRATED_PRESCRIPTIONS: { name: "Xuất toa thuốc điện tử", description: "Xuất toa thuốc điện tử" },

    BFF_GET_ELECTRONIC_INVOICES: { name: "Truy cập màn Tích hợp hóa đơn điện tử", description: "Truy cập màn Tích hợp hóa đơn điện tử" },
    GET_ALL_ELECTRONIC_INVOICES: { name: "Xem tất cả hóa đơn điện tử", description: "Xem tất cả hóa đơn điện tử" },
    GET_ELECTRONIC_INVOICES: { name: "Xem danh sách hóa đơn điện tử", description: "Xem danh sách hóa đơn điện tử" },
    GET_ELECTRONIC_INVOICE: { name: "Xem hóa đơn điện tử", description: "Xem hóa đơn điện tử" },
    SEND_ELECTRONIC_INVOICE: { name: "Gửi hóa đơn điện tử", description: "Gửi hóa đơn điện tử" },
    EXPORT_ELECTRONIC_INVOICES: { name: "Xuất hóa đơn điện tử", description: "Xuất hóa đơn điện tử" },
    VERIFY_ELECTRONIC_INVOICE: { name: "Xác thực hóa đơn điện tử", description: "Xác thực hóa đơn điện tử" },

    BFF_GET_INVOICE_PRODUCTS: { name: "Truy cập màn cấu hình Sản phẩm hóa đơn điện tử", description: "Truy cập màn cấu hình Sản phẩm hóa đơn điện tử" },
    GET_INVOICE_PRODUCTS: { name: "Xem danh sách cấu hình sản phẩm hóa đơn điện tử", description: "Xem danh sách cấu hình sản phẩm hóa đơn điện tử" },
    GET_INVOICE_PRODUCT: { name: "Xem cấu hình sản phẩm hóa đơn điện tử", description: "Xem cấu hình sản phẩm hóa đơn điện tử" },
    EXPORT_INVOICE_PRODUCTS: { name: "Xuất cấu hình sản phẩm hóa đơn điện tử", description: "Xuất cấu hình sản phẩm hóa đơn điện tử" },
    UPDATE_INVOICE_PRODUCT: { name: "Chỉnh sửa cấu hình sản phẩm hóa đơn điện tử", description: "Chỉnh sửa cấu hình sản phẩm hóa đơn điện tử" },

    UPDATE_CUSTOMER_APP_DOWNLOAD: { name: "Chỉnh sửa trạng thái mobile app", description: "Chỉnh sửa trạng thái mobile app" },

    BFF_GET_EVALUATION_METRIC_SETTINGS: { name: "Truy cập màn tiêu chí đánh giá", description: "Truy cập màn tiêu chí đánh giá" },
    GET_EVALUATION_METRIC: { name: "Xem tiêu chí đánh giá", description: "Xem tiêu chí đánh giá" },
    CREATE_EVALUATION_METRIC: { name: "Tạo tiêu chí đánh giá", description: "Tạo tiêu chí đánh giá" },
    UPDATE_EVALUATION_METRIC: { name: "Chỉnh sửa tiêu chí đánh giá", description: "Chỉnh sửa tiêu chí đánh giá" },
    DELETE_EVALUATION_METRIC: { name: "Xóa tiêu chí đánh giá", description: "Xóa tiêu chí đánh giá" },
    CREATE_EVALUATION_METRIC_INDICATOR: { name: "Tạo dấu hiệu nhận biết", description: "Tạo dấu hiệu nhận biết" },
    UPDATE_EVALUATION_METRIC_INDICATOR: { name: "Chỉnh sửa dấu hiệu nhận biết", description: "Chỉnh sửa dấu hiệu nhận biết" },
    DELETE_EVALUATION_METRIC_INDICATOR: { name: "Xóa dấu hiệu nhận biết", description: "Xóa dấu hiệu nhận biết" },

    BFF_GET_LEAD_TYPE_SETTINGS: { name: "Truy cập màn cài đặt Phân loại lead", description: "Truy cập màn cài đặt Phân loại lead" },
    GET_LEAD_TYPES: { name: "Xem danh sách Phân loại lead", description: "Xem danh sách Phân loại lead" },
    GET_LEAD_TYPE: { name: "Xem chi tiết Phân loại lead", description: "Xem chi tiết Phân loại lead" },
    CREATE_LEAD_TYPE: { name: "Tạo Phân loại lead", description: "Tạo Phân loại lead" },
    UPDATE_LEAD_TYPE: { name: "Chỉnh sửa Phân loại lead", description: "Chỉnh sửa Phân loại lead" },

    BFF_GET_CAMPAIGN_SETTINGS: { name: "Truy cập màn cài đặt chiến dịch", description: "Truy cập màn cài đặt chiến dịch" },
    GET_CAMPAIGNS: { name: "Xem danh sách chiến dịch", description: "Xem danh sách chiến dịch" },
    GET_CAMPAIGN: { name: "Xem chi tiết chiến dịch", description: "Xem chi tiết chiến dịch" },
    CREATE_CAMPAIGN: { name: "Tạo chiến dịch", description: "Tạo chiến dịch" },
    UPDATE_CAMPAIGN: { name: "Chỉnh sửa chiến dịch", description: "Chỉnh sửa chiến dịch" },

    GET_LEAD_NOTES: { name: "Xem danh sách ghi chú lead", description: "Xem danh sách ghi chú lead" },
    GET_LEAD_NOTE: { name: "Xem chi tiết ghi chú lead", description: "Xem chi tiết ghi chú lead" },
    CREATE_LEAD_NOTE: { name: "Tạo ghi chú lead", description: "Tạo ghi chú lead" },
    UPDATE_LEAD_NOTE: { name: "Chỉnh sửa ghi chú lead", description: "Chỉnh sửa ghi chú lead" },

    CREATE_COMPLAINT_INSTRUCTION: { name: "Tạo hướng dẫn xử lý khiếu nại", description: "Tạo hướng dẫn xử lý khiếu nại" },
    UPDATE_COMPLAINT_INSTRUCTION: { name: "Chỉnh sửa hướng dẫn xử lý khiếu nại", description: "Chỉnh sửa hướng dẫn xử lý khiếu nại" },
    GET_COMPLAINT_INSTRUCTIONS: { name: "Xem danh sách hướng dẫn xử lý khiếu nại", description: "Xem danh sách hướng dẫn xử lý khiếu nại" },

    VIEW_CONSUMABLES_REPORT: { name: "Xem báo cáo vật tư tiêu hao", description: "Xem báo cáo vật tư tiêu hao" },
    EXPORT_CONSUMABLES_REPORT: { name: "Xuất báo cáo vật tư tiêu hao", description: "Xuất báo cáo vật tư tiêu hao" },
    BFF_GET_CONSUMABLES_REPORT: { name: "Truy cập màn Báo cáo vật tư tiêu hao", description: "Truy cập màn Báo cáo vật tư tiêu hao" },
    BFF_GET_CONSUMABLES_COST_REPORT: { name: "Truy cập màn Báo cáo chi phí vật tư tiêu hao", description: "Truy cập màn Báo cáo chi phí vật tư tiêu hao" },
    VIEW_CONSUMABLES_COST_REPORT: { name: "Xem báo cáo chi phí vật tư tiêu hao", description: "Xem báo cáo chi phí vật tư tiêu hao" },
    EXPORT_CONSUMABLES_COST_REPORT: { name: "Xuất báo cáo chi phí vật tư tiêu hao", description: "Xuất báo cáo chi phí vật tư tiêu hao" },

    BFF_GET_SPECIAL_CONSUMABLES: { name: "Truy cập màn Bộ dịch vụ có vật tư tiêu hao đặc biệt", description: "Truy cập màn Bộ dịch vụ có vật tư tiêu hao đặc biệt" },
    GET_SPECIAL_CONSUMABLES: { name: "Xem danh sách bộ dịch vụ có vật tư tiêu hao đặc biệt", description: "Xem danh sách bộ dịch vụ có vật tư tiêu hao đặc biệt" },
    GET_SPECIAL_CONSUMABLE: { name: "Xem chi tiết bộ dịch vụ có vật tư tiêu hao đặc biệt", description: "Xem chi tiết bộ dịch vụ có vật tư tiêu hao đặc biệt" },
    CREATE_SPECIAL_CONSUMABLE: { name: "Tạo bộ dịch vụ có vật tư tiêu hao đặc biệt", description: "Tạo bộ dịch vụ có vật tư tiêu hao đặc biệt" },
    UPDATE_SPECIAL_CONSUMABLE: { name: "Chỉnh sửa bộ dịch vụ có vật tư tiêu hao đặc biệt", description: "Chỉnh sửa bộ dịch vụ có vật tư tiêu hao đặc biệt" },
    EXPORT_SPECIAL_CONSUMABLES: { name: "Xuất danh sách bộ dịch vụ có vật tư tiêu hao đặc biệt", description: "Xuất danh sách bộ dịch vụ có vật tư tiêu hao đặc biệt" },

    GET_CONSUMABLE_TYPES: { name: "Xem danh sách loại vật tư tiêu hao", description: "Xem danh sách loại vật tư tiêu hao" },
    GET_CONSUMABLE_TYPE: { name: "Xem chi tiết loại vật tư tiêu hao", description: "Xem chi tiết loại vật tư tiêu hao" },
    CREATE_CONSUMABLE_TYPE: { name: "Tạo loại vật tư tiêu hao", description: "Tạo loại vật tư tiêu hao" },
    UPDATE_CONSUMABLE_TYPE: { name: "Chỉnh sửa loại vật tư tiêu hao", description: "Chỉnh sửa loại vật tư tiêu hao" },
    EXPORT_CONSUMABLE_TYPES: { name: "Xuất danh sách loại vật tư tiêu hao", description: "Xuất danh sách loại vật tư tiêu hao" },

    BFF_GET_INVENTORY_REPORT: { name: "Truy cập màn Báo cáo nhập xuất tồn", description: "Truy cập màn Báo cáo nhập xuất tồn" },
    GET_INVENTORY_REPORT: { name: "Xem Báo cáo nhập xuất tồn", description: "Xem Báo cáo nhập xuất tồn" },
    EXPORT_INVENTORY_REPORT: { name: "Xuất Báo cáo nhập xuất tồn", description: "Xuất Báo cáo nhập xuất tồn" },
    GET_DETAIL_INVENTORY_REPORT: { name: "Xem chi tiết Báo cáo xuất nhập tồn", description: "Xem chi tiết Báo cáo xuất nhập tồn" },

    CREATE_NOTIFICATION_TEMPLATE: { name: "Tạo mẫu thông báo", description: "Tạo mẫu thông báo" },
    UPDATE_NOTIFICATION_TEMPLATE: { name: "Chỉnh sửa mẫu thông báo", description: "Chỉnh sửa mẫu thông báo" },
    GET_NOTIFICATION_TEMPLATE: { name: "Xem mẫu thông báo", description: "Xem mẫu thông báo" },
    GET_NOTIFICATION_TEMPLATES: { name: "Xem danh sách mẫu thông báo", description: "Xem danh sách mẫu thông báo" },
    BFF_GET_NOTIFICATION_TEMPLATES: { name: "Truy cập màn Danh sách mẫu thông báo", description: "Truy cập màn Danh sách mẫu thông báo" },
    GET_NOTIFICATION_TEMPLATE_PARAMS: { name: "Xem danh sách tham số mẫu thông báo", description: "Xem danh sách tham số mẫu thông báo" },
    BFF_GET_NOTIFICATION_HISTORIES: { name: "Truy cập màn Lịch sử thông báo", description: "Truy cập màn Lịch sử thông báo" },
  };

  // Check and create permissions
  for (const permission of permissionNames) {
    const p = permissions[permission as keyof typeof permissions];

    if (p) {
      await prisma.authServicePermission.upsert({
        where: { code: permission },
        create: {
          platformId: 1,
          name: p.name,
          description: p.description,
          code: permission,
        },
        update: {
          name: p.name,
          description: p.description,
        },
      });
    } else {
      await prisma.authServicePermission.upsert({
        where: { code: permission },
        create: {
          platformId: 1,
          name: permission,
          description: permission,
          code: permission,
        },
        update: {
          name: permission,
          description: permission,
        },
      });
    }
  }

  // Define role-permission mappings
  const rolePermissions = {
    ADMIN: Object.values(PermissionNameType), // Assign all permissions to ADMIN
    USER: ["GET_USER", "UPDATE_USER"], // Assign specific permissions to USER
  };

  // Check and create role-permission associations
  for (const [roleName, permissions] of Object.entries(rolePermissions)) {
    const role = await prisma.authServiceRole.findFirst({
      where: { name: roleName },
    });

    if (!role) continue; // If role does not exist, skip

    for (const permissionName of permissions) {
      const permission = await prisma.authServicePermission.findUnique({
        where: { code: permissionName as PermissionNameType },
      });

      if (!permission) continue; // If permission does not exist, skip

      // Check if role-permission association already exists
      const existingAssociation = await prisma.authServiceRolesOnPermissions.findUnique({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
      });

      // If association does not exist, create new one
      if (!existingAssociation) {
        await prisma.authServiceRolesOnPermissions.create({
          data: {
            platformId: 1,
            roleId: role.id,
            permissionId: permission.id,
          },
        });
      }
    }
  }

  console.log(`Seeding ${permissionNames.length} permissions completed.`);
}

async function createAppointmentStatus() {
  const APPOINTMENT_STATUS = [
    {
      platformId: 1,
      name: "Chưa đến hẹn",
      color: "#7BD1A6",
    },
    {
      platformId: 1,
      name: "Đã đến",
      color: "#659EEA",
    },
    {
      platformId: 1,
      name: "Hủy hẹn",
      color: "#FF974D",
    },
    {
      platformId: 1,
      name: "Trễ hẹn",
      color: "#FD664E",
    }
  ]

  const createdAppointmentStatus = await prisma.scheduleServiceAppointmentStatus.createMany({
    data: APPOINTMENT_STATUS,
    skipDuplicates: true,
  });

  console.log(`Seeding ${createdAppointmentStatus.count} appointment status completed.`);
}

async function createProductTypes() {
  const createdProductTypes = await prisma.productServiceProductType.createMany({
    data: [
      { id: 1, platformId: 1, name: 'Dịch vụ', color: '#C6EBD3' },
      { id: 2, platformId: 1, name: 'Vật lý', color: '#BAC4F7' },
      { id: 3, platformId: 1, name: 'Combo dịch vụ', color: '#C6EBD3' },
      { id: 4, platformId: 1, name: 'Combo vật lý', color: '#BAC4F7' },
      { id: 5, platformId: 1, name: 'Phi vật lý', color: '#FF974D' },
    ],
    skipDuplicates: true,
  });
  console.log(`Seeding ${createdProductTypes.count} product type completed.`);
}

async function createVat() {
  const VATS = [0, 0.05, 0.08, 0.1]
  const countVats = await prisma.productServiceVat.count();
  if (countVats > 0) return;

  for (let i = 0; i < VATS.length; i++) {
    const name = `Thuế ${VATS[i]}%`;

    const vatExist = await prisma.productServiceVat.findFirst({
      where: { name },
    });
    if (!vatExist) {
      await prisma.productServiceVat.create({
        data: {
          platformId: 1,
          name,
          rate: VATS[i],
          isActive: true,
        },
      });
    }
  }

  console.log("Seeding 4 product VATs completed.");
}

async function createCustomerTiers() {

  const listTiers = [
    {
      platformId: 1,
      name: 'Hạng Member',
      color: '#B6D5FD',
      minAccumulatedPoint: 0,
      maxAccumulatedPoint: 5 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
    {
      platformId: 1,
      name: 'Hạng Bạc',
      color: '#C6EBD3',
      minAccumulatedPoint: 5 * 1000 * 1000,
      maxAccumulatedPoint: 10 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
    {
      platformId: 1,
      name: 'Hạng Vàng',
      color: '#FFD2B2',
      minAccumulatedPoint: 10 * 1000 * 1000,
      maxAccumulatedPoint: 20 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
    {
      platformId: 1,
      name: 'Hạng Kim Cương',
      color: '#BAC4F7',
      minAccumulatedPoint: 20 * 1000 * 1000,
      maxAccumulatedPoint: 50 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
    {
      platformId: 1,
      name: 'Hạng Bạch Kim',
      color: '#FFBDB2',
      minAccumulatedPoint: 50 * 1000 * 1000,
      maxAccumulatedPoint: 1000 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
  ];
  const customerTiers = await prisma.customerServiceTier.createMany({
    data: listTiers,
    skipDuplicates: true,
  });
  console.log(`Seeding ${customerTiers.count} customer tiers completed.`);
}

async function createProductServiceTiers() {

  const listTiers = [
    {
      platformId: 1,
      name: 'Hạng Member',
      color: '#B6D5FD',
      minAccumulatedPoint: 0,
      maxAccumulatedPoint: 5 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
    {
      platformId: 1,
      name: 'Hạng Bạc',
      color: '#C6EBD3',
      minAccumulatedPoint: 5 * 1000 * 1000,
      maxAccumulatedPoint: 10 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
    {
      platformId: 1,
      name: 'Hạng Vàng',
      color: '#FFD2B2',
      minAccumulatedPoint: 10 * 1000 * 1000,
      maxAccumulatedPoint: 20 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
    {
      platformId: 1,
      name: 'Hạng Kim Cương',
      color: '#BAC4F7',
      minAccumulatedPoint: 20 * 1000 * 1000,
      maxAccumulatedPoint: 50 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
    {
      platformId: 1,
      name: 'Hạng Bạch Kim',
      color: '#FFBDB2',
      minAccumulatedPoint: 50 * 1000 * 1000,
      maxAccumulatedPoint: 1000 * 1000 * 1000,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999),
    },
  ];
  const productServiceTiers = await prisma.productServiceTier.createMany({
    data: listTiers,
    skipDuplicates: true,
  });
  console.log(`Seeding ${productServiceTiers.count} product service tiers completed.`);
}

async function createCommissionTypes() {
  const listCommissionTypes = [
    {
      platformId: 1,
      name: "Đơn hàng",
      color: "#659EEA",
    },
    {
      platformId: 1,
      name: "Lượt sử dụng dịch vụ",
      color: "#7BD1A6",
    },
  ];

  const countCommissionTypes = await prisma.productServiceCommissionType.count();

  if (countCommissionTypes >= listCommissionTypes.length) return;

  const commissionTypes = await prisma.productServiceCommissionType.createMany({
    data: listCommissionTypes,
    skipDuplicates: true,
  });

  console.log(`Seeding ${commissionTypes.count} commission types completed.`);
}

async function createAutocompleteOptions() {
  const contactChannelNames = [
    "Chưa xác định", "Website", "Facebook inbox", "Google", "Youtube", "Hotline", "Zalo",
    "Facebook Comment", "SEO", "Tiktok", "App Mobile", "Tự đến",
  ];

  const companySourceNames = [
    "Đi chung", "Được bạn giới thiệu (tặng phí khám 100k, đi 1 mình)", "Được bạn giới thiệu",
    "Đi ngang qua thấy", "Biển quảng cáo ngoài trời", "Facebook", "Google", "Website O2skin.vn",
    "Ghế đá", "Báo chí", "Thương mại điện tử", "Vãng lai", "Tiktok O2skin", "Tiktoker",
    "Được bạn giới thiệu (tặng phí khám 100k, đi chung)",
  ];

  const tiktokerNames = [
    "Quỳnh Gờ", "Henry", "Linh Baeli", "Quỳnh Nguyễn", "Trần Hồng Phúc", "FOXIE (phóc xì)",
    "Hoàng Thạch", "Duy Phạm", "Jimmy 1 Tạ", "Nhà của Én", "Hải Vót", "Daily Thảo Quyên",
    "Lem Đi Shopping", "Thanh Thắng", "Marko", "Đào", "Khôi Nguyên", "Hàng Ninh", "Trang Đoàn",
  ];

  const mapOptions = (names: string[], type: OptionType) =>
    names.map((name, _index) => ({
      platformId: 1,
      name,
      type,
    }));

  const listAutocompleteOptions = [
    ...mapOptions(contactChannelNames, OptionType.CONTACT_CHANNEL),
    ...mapOptions(companySourceNames, OptionType.COMPANY_SOURCE),
    ...mapOptions(tiktokerNames, OptionType.TIKTOKER),
  ];

  const autocompleteOptions = await prisma.customerServiceAutocompleteOption.createMany({
    data: listAutocompleteOptions,
    skipDuplicates: true,
  });

  console.log(`Seeding ${autocompleteOptions.count} autocomplete options completed.`);
}

async function createWorkShifts() {
  const workShifts: Prisma.ScheduleServiceShiftUncheckedCreateInput[] = [];
  const startTime = new Date('2024-02-07T08:00:00.218Z');
  let currentTime = new Date(startTime);

  while (currentTime < new Date('2024-02-07T22:00:00.218Z')) {
    const endTime = new Date(currentTime.getTime() + 30 * 60000);

    const shift: Prisma.ScheduleServiceShiftUncheckedCreateInput = {
      platformId: 1,
      start: currentTime.toISOString(),
      end: endTime.toISOString(),
      isActive: true,
    };

    workShifts.push(shift);
    currentTime = endTime;
  }

  const createdWorkShifts = await prisma.scheduleServiceShift.createMany({
    data: workShifts,
    skipDuplicates: true,
  });


  console.log(`Seeding ${createdWorkShifts.count} work shifts completed.`);
}

async function main() {
  // await createDefaultUser();
  await createPermissions();
  // await createAppointmentStatus();
  // await createProductTypes();
  // await createVat();
  // await createCustomerTiers();
  // await createCommissionTypes();
  // await createAutocompleteOptions();
  // await createCommissionTypes();
  // await createAutocompleteOptions();
  // await createWorkShifts();
}

// execute the main function
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // close Prisma Client at the end
    await prisma.$disconnect();
  });
