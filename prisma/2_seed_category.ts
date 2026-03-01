import { CategoryType, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function createCategories() {
  const branchCategories = [
    {
      platformId: 1,
      name: 'Chi nhánh quận 3',
      description: 'Chi nhánh quận 3',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.branch,
      metadata: {
        name: "Nguyễn Thị Thùy Dương",
        address: 'Số 292/15 - 292/15A Đường Cách Mạng Tháng Tám, Phường 10, Quận 3, Thành phố Hồ Chí Minh 700000, Vietnam',
        code: '02skin.quan3'
      },
    },
    {
      platformId: 1,
      name: 'Thủ Đức',
      description: 'Thủ Đức',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.branch,
      metadata: {
        name: "Đoàn Thị Thiện Tâm",
        address: '13A-13B, đường Thống Nhất, Phường Bình Thọ, Tp. Thủ Đức',
        code: 'o2skin.thuduc'
      },
    },
    {
      platformId: 1,
      name: 'Cần Thơ',
      description: 'Cần Thơ',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.branch,
      metadata: {
        name: "Võ Thanh Toàn",
        address:
          'Số MG1 – 12 Vincom Shophouse Xuân Khánh: số 209, đường 30/4, Phường Xuân Khánh, Quận Ninh Kiều, TP. Cần Thơ (hướng nhìn ra sông)',
        code: 'o2skin.cantho'
      },
    },
    {
      platformId: 1,
      name: 'Bình Thạnh',
      description: 'Bình Thạnh',
      address: 'Sài gòn, Việt nam',
      color: '#BAC4F7',
      categoryType: CategoryType.branch,
      metadata: {
        name: "Nguyễn Thị Thanh Vân",
        address: 'Số 02 đường Võ Oanh, Phường 25, Quận Bình Thạnh, Tp. Hồ Chí Minh',
        code: 'o2skin.binhthanh'
      },
    },
    {
      platformId: 1,
      name: 'Gò Vấp',
      description: 'Gò Vấp',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.branch,
      metadata: {
        name: "Chu Văn Phú",
        address: 'Số 36 đường số 8, Khu Dân Cư Cityland Park Hills, Phường 10, Quận Gò Vấp, TP. Hồ Chí Minh.',
        code: 'o2skin.govap',
      },
    },
    {
      platformId: 1,
      name: 'Online',
      description: 'Online',
      address: 'Sài gòn, Việt Nam',
      color: '#ECF8EE',
      categoryType: CategoryType.branch,
      metadata: {
        address: 'Online',
        code: 'o2skin.quan10'
      },
    },
  ];

  const warehouseCategories = [
    {
      platformId: 1,
      name: 'Chi nhánh quận 3',
      description: 'Chi nhánh quận 3',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.warehouse,
      metadata: {
        address: 'Số 292/15 - 292/15A Đường Cách Mạng Tháng Tám, Phường 10, Quận 3, Thành phố Hồ Chí Minh 700000, Vietnam',
        code: 'KQ3'
      },
    },
    {
      platformId: 1,
      name: 'Thủ Đức',
      description: 'Thủ Đức',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.warehouse,
      metadata: {
        address: '13A-13B, đường Thống Nhất, Phường Bình Thọ, Tp. Thủ Đức',
        code: 'KTD'
      },
    },
    {
      platformId: 1,
      name: 'Cần Thơ',
      description: 'Cần Thơ',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.warehouse,
      metadata: {
        address:
          'Số MG1 – 12 Vincom Shophouse Xuân Khánh: số 209, đường 30/4, Phường Xuân Khánh, Quận Ninh Kiều, TP. Cần Thơ (hướng nhìn ra sông)',
        code: 'KCT'
      },
    },
    {
      platformId: 1,
      name: 'Bình Thạnh',
      description: 'Bình Thạnh',
      address: 'Sài gòn, Việt nam',
      color: '#BAC4F7',
      categoryType: CategoryType.warehouse,
      metadata: {
        address: 'Số 31/3 Điện Biên Phủ, Phường 15, Quận Bình Thạnh, TP. Hồ Chí Minh',
        code: 'KDBP'
      },
    },
    {
      platformId: 1,
      name: 'Gò Vấp',
      description: 'Gò Vấp',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.warehouse,
      metadata: {
        address: 'Số 36 đường số 8, Khu Dân Cư Cityland Park Hills, Phường 10, Quận Gò Vấp, TP. Hồ Chí Minh.',
        code: 'KGV',
      },
    },
    {
      platformId: 1,
      name: 'Online',
      description: 'Online',
      address: 'Sài gòn, Việt Nam',
      color: '#ECF8EE',
      categoryType: CategoryType.warehouse,
      metadata: {
        address: 'Online',
        code: 'KOL'
      },
    },
  ];

  const departmentCategories = [
    {
      platformId: 1,
      name: 'Kinh doanh',
      description: 'Gồm các bạn nhân viên sales, telesales',
      address: 'Sài gòn, Việt Nam',
      color: '#659EEA',
      categoryType: CategoryType.department,
    },
    {
      platformId: 1,
      name: 'CSKH',
      description: 'Gồm các bạn CSKH khách hàng, chuyên tiếp nhận các cuộc gọi của khách hàng',
      address: 'Sài gòn, Việt Nam',
      color: '#659EEA',
      categoryType: CategoryType.department,
    },
    {
      platformId: 1,
      name: 'Phòng khám',
      description: 'Bao gồm các chức danh: điều phối, bác sĩ, dược sĩ tư vấn, điều dưỡng, thu ngân',
      address: 'Sài gòn, Việt Nam',
      color: '#75CB56',
      categoryType: CategoryType.department,
    },
    {
      platformId: 1,
      name: 'Kế toán',
      description: 'Kế toán kho',
      address: 'Sài gòn, Việt Nam',
      color: '#FF6A55',
      categoryType: CategoryType.department,
    },
    {
      platformId: 1,
      name: 'Nhân sự',
      description: 'Bộ phận hành chính nhân sự, C&B',
      address: 'Sài gòn, Việt nam',
      color: '#8E59FF',
      categoryType: CategoryType.department,
    },
    {
      platformId: 1,
      name: 'BOD',
      description: 'Giám đốc vận hành, giám đốc điều hành,...',
      address: 'Sài gòn, Việt nam',
      color: '#8E59FF',
      categoryType: CategoryType.department,
    },
  ];

  const titleCategories = [
    {
      platformId: 1,
      name: 'Administrator',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Admin',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Điều phối viên',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Trưởng dược sĩ tư vấn',
      address: 'Sài gòn, Việt Nam',
      color: '#BAC4F7',
      categoryType: CategoryType.title,
      metadata: {
        isPharmacist: true,
      },
    },
    {
      platformId: 1,
      name: 'Nhân viên thanh toán',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Bác sĩ',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Dược sĩ tư vấn',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.title,
      metadata: {
        isPharmacist: true,
      },
    },
    {
      platformId: 1,
      name: 'Kế toán',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'CSKH',
      address: 'Sài gòn, Việt Nam',
      color: '#BAC4F7',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Sales Admin',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Trưởng dược sĩ phát thuốc',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.title,
      metadata: {
        isPharmacist: true,
      },
    },
    {
      platformId: 1,
      name: 'Điều dưỡng',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Other',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Kế toán bán hàng',
      address: 'Sài gòn, Việt Nam',
      color: '#BAC4F7',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Trưởng điều dưỡng',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Admin',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Dược sĩ phát thuốc',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.title,
      metadata: {
        isPharmacist: true,
      },
    },
    {
      platformId: 1,
      name: 'Thiết kế',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Trưởng điều phối viên',
      address: 'Sài gòn, Việt Nam',
      color: '#BAC4F7',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Bác sĩ Admin',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Semi root',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Tele Sale',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Kế toán kho',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Thiết lập',
      address: 'Sài gòn, Việt Nam',
      color: '#BAC4F7',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Marketing',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Báo cáo số liệu',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Trưởng bác sĩ',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.title,
    },
    {
      platformId: 1,
      name: 'Tất cả các chức danh',
      address: 'Sài gòn, Việt Nam',
      color: '#659EEA',
      categoryType: CategoryType.title,
      metadata: {
        isGeneral: true,
      }
    },
  ];

  const productServiceCategories = [
    {
      platformId: 1,
      name: 'Khám bác sĩ',
      description: 'Khách hàng khám bác sĩ, có thể kèm theo chăm sóc da',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.product_service,
    },
    {
      platformId: 1,
      name: 'Chăm sóc da',
      description: 'Khách hàng chỉ chăm sóc da bởi điều dưỡng',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.product_service,
    },
    {
      platformId: 1,
      name: 'Chỉ mua thuốc',
      description: 'Khách hàng chỉ đến mua thuốc',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.product_service,
    },
    {
      platformId: 1,
      name: 'Khám bác sĩ + Chăm sóc da',
      description: 'Khách hàng đến mua thuốc và Chăm sóc da',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.product_service,
    },
  ];

  const paymentMethodCategories = [
    {
      platformId: 1,
      name: 'Điểm tích lũy',
      description: 'Thanh toán bằng điểm Loyalty',
      address: '',
      color: '#B6D5FD',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Chuyển khoản',
      description: 'Chuyển khoản qua tài khoản ngân hàng',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Quẹt thẻ',
      description: 'Chuyển khoản bằng thẻ',
      address: 'Sài gòn, Việt Nam',
      color: '#BAC4F7',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'mPOS',
      description: 'Thanh toán bằng mPOS',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Tiền mặt',
      description: 'Khách đưa tiền mặt',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'MOMO',
      description: 'Khách chuyển bằng Momo',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'VNPAY',
      description: 'Khách quét mã VNPAY',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'VNPost',
      description: 'Khách thanh toán qua VNPost',
      address: 'Sài gòn, Việt Nam',
      color: '#BAC4F7',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'GHTK',
      description: 'Khách thanh toán qua GHTK',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Lazada',
      description: 'Khách thanh toán qua Lazada',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Shopee',
      description: 'Khách thanh toán qua Shopee',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Shopee Pay',
      description: 'Khách thanh toán qua Shopee Pay',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'SuperShip',
      description: 'Khách thanh toán qua SuperShip',
      address: 'Sài gòn, Việt Nam',
      color: '#BAC4F7',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Lazada',
      description: 'Khách thanh toán qua Lazada',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Tiki',
      description: 'Khách thanh toán qua Tiki',
      address: 'Sài gòn, Việt Nam',
      color: '#FFD2B2',
      categoryType: CategoryType.payment_method,
    },
    {
      platformId: 1,
      name: 'Khách hàng nợ',
      description: 'Khách hàng nợ',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.payment_method,
    },
  ];

  const groupCategories = [
    {
      platformId: 1,
      name: 'Khách thường',
      color: '#B6D5FD',
      categoryType: CategoryType.customer_group,
      metadata: {
        isStudent: false,
      }
    },
    {
      platformId: 1,
      name: 'Học sinh/ Sinh viên',
      color: '#C6EBD3',
      categoryType: CategoryType.customer_group,
      metadata: {
        isStudent: true,
      }
    },
    {
      platformId: 1,
      name: 'Khách đặc biệt',
      color: '#BAC4F7',
      categoryType: CategoryType.customer_group,
      metadata: {
        isStudent: false,
      }
    },
    {
      platformId: 1,
      name: 'VIP',
      color: '#FFBDB2',
      categoryType: CategoryType.customer_group,
      metadata: {
        isStudent: false,
      }
    },
    {
      platformId: 1,
      name: 'Khác',
      color: '#FFD2B2',
      categoryType: CategoryType.customer_group,
      metadata: {
        isStudent: false,
      }
    },
  ];

  const exportTypeCategories = [
    {
      platformId: 1,
      name: 'Xuất đơn bán',
      color: '#B6D5FD',
      categoryType: CategoryType.export_type,
    },
    {
      platformId: 1,
      name: 'Xuất trả hàng NCC',
      color: '#C6EBD3',
      categoryType: CategoryType.export_type,
    },
    {
      platformId: 1,
      name: 'Xuất tiêu hủy',
      color: '#FFBDB2',
      categoryType: CategoryType.export_type,
    },
    {
      platformId: 1,
      name: 'Xuất Khác',
      color: '#FFD2B2',
      categoryType: CategoryType.export_type,
    },
    {
      platformId: 1,
      name: 'Chuyển hàng giữa các kho',
      color: '#FFD2B2',
      categoryType: CategoryType.export_type,
    },
    {
      platformId: 1,
      name: 'Chuyển hàng giữa các khu vực',
      color: '#FFD2B2',
      categoryType: CategoryType.export_type,
    },
  ];

  const importTypeCategories = [
    {
      platformId: 1,
      name: 'Nhập hàng NCC',
      color: '#7BD1A6',
      categoryType: CategoryType.import_type,
    },
    {
      platformId: 1,
      name: 'Nhập hàng trả lại',
      color: '#FFBDB2',
      categoryType: CategoryType.import_type,
    },
    {
      platformId: 1,
      name: 'Nhập khác',
      color: '#FFD2B2',
      categoryType: CategoryType.import_type,
    },
    {
      platformId: 1,
      name: 'Chuyển hàng giữa các kho',
      color: '#FFD2B2',
      categoryType: CategoryType.import_type,
    },
    {
      platformId: 1,
      name: 'Chuyển hàng giữa các khu vực',
      color: '#FFD2B2',
      categoryType: CategoryType.import_type,
    },
  ];

  const stockZoneCategories = [
    {
      platformId: 1,
      name: 'Hàng bán',
      description: 'Description for stock zone',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      metadata: {
        isSaleArea: true,
      },
      categoryType: CategoryType.stock_zone,
    },
    {
      platformId: 1,
      name: 'Hàng chờ xử lý',
      description: 'Description for branch',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      metadata: {
        isSaleArea: false,
      },
      categoryType: CategoryType.stock_zone,
    },
    {
      platformId: 1,
      name: 'Hàng hỏng',
      description: 'Description for branch',
      address: 'Sài gòn, Việt Nam',
      color: '#FFBDB2',
      metadata: {
        isSaleArea: false,
      },
      categoryType: CategoryType.stock_zone,
    },
  ];

  const uomCategories = [
    {
      platformId: 1,
      name: 'Tube',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Viên',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Hộp',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Gói',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Tuýp',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Bộ 4 tube 9ml',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Chai',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Bịch',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Hũ',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Lọ',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Ống',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
    {
      platformId: 1,
      name: 'Cái',
      color: '#FFBDB2',
      categoryType: CategoryType.unit_of_measurement,
    },
  ];

  const dosageCategories = [
    {
      platformId: 1,
      name: 'Lần',
      color: '#FFBDB2',
      categoryType: CategoryType.dosage_unit,
    },
    {
      platformId: 1,
      name: 'Viên',
      color: '#FFBDB2',
      categoryType: CategoryType.dosage_unit,
    },
  ];

  const routineCategories = [
    {
      platformId: 1,
      name: 'Trang điểm',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Tế bào chết',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Mặt nạ',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Dưỡng da',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Kem chống nắng',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Sản phẩm làm sạch',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Tẩy trang',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Nước cân bằng',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Điều trị',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
    {
      platformId: 1,
      name: 'Chưa thiết lập',
      color: '#FFBDB2',
      categoryType: CategoryType.routine,
    },
  ];

  const productPathologyCategories = [
    {
      platformId: 1,
      name: 'Mụn thâm',
      color: '#FFBDB2',
      categoryType: CategoryType.product_pathology,
    },
    {
      platformId: 1,
      name: 'Mụn viêm',
      color: '#FFBDB2',
      categoryType: CategoryType.product_pathology,
    },
    {
      platformId: 1,
      name: 'Da khô',
      color: '#FFBDB2',
      categoryType: CategoryType.product_pathology,
    },
    {
      platformId: 1,
      name: 'Da nhờn',
      color: '#FFBDB2',
      categoryType: CategoryType.product_pathology,
    },
  ];

  const productBenefitCategories = [
    {
      platformId: 1,
      name: 'Giảm mụn',
      color: '#FFBDB2',
      categoryType: CategoryType.product_benefit,
    },
    {
      platformId: 1,
      name: 'Cấp ẩm',
      color: '#FFBDB2',
      categoryType: CategoryType.product_benefit,
    },
    {
      platformId: 1,
      name: 'Phục hồi',
      color: '#FFBDB2',
      categoryType: CategoryType.product_benefit,
    },
    {
      platformId: 1,
      name: 'Sáng da',
      color: '#FFBDB2',
      categoryType: CategoryType.product_benefit,
    },
  ];

  const productDistributionChannelCategories = [
    {
      platformId: 1,
      name: 'Kênh thị trường',
      color: '#FFBDB2',
      categoryType: CategoryType.product_distribution_channel,
    },
    {
      platformId: 1,
      name: 'Kênh phòng khám',
      color: '#FFBDB2',
      categoryType: CategoryType.product_distribution_channel,
    },
  ];

  const productActiveIngredientCategories = [
    {
      platformId: 1,
      name: 'Isotretinoin',
      color: '#FFBDB2',
      categoryType: CategoryType.product_active_ingredient,
      metadata: {
        cumulativeDose: 100,
      },
    },
    {
      platformId: 1,
      name: 'Clindamycin',
      color: '#FFBDB2',
      categoryType: CategoryType.product_active_ingredient,
      metadata: {
        cumulativeDose: 100,
      },
    },
  ];

  const productConsumerUnitCategories = [
    {
      platformId: 1,
      name: 'g',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'Cái',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'Miếng',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'ml',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'Lít',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'Đôi',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'Cm',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'Cuộn',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'Bình',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
    {
      platformId: 1,
      name: 'Gói',
      color: '#B2E5FF',
      categoryType: CategoryType.product_consumer_unit,
    },
  ];

  const brandCategories = [
    {
      platformId: 1,
      name: 'Maybelline',
      description: 'Maybelline',
      address: 'Sài gòn, Việt Nam',
      color: '#B6D5FD',
      categoryType: CategoryType.brand,
      metadata: {
        taxCode: '0402216121',
        contactName: 'Nguyễn Bá Trọng',
        contactPhone: '0965823654',
        contactEmail: 'batrong@gmail.com',
        address: '343/5F Đ. Tô Hiến Thành, Phường 13, Quận 10, Thành phố Hồ Chí Minh 700000, Vietnam',
      },
    },
    {
      platformId: 1,
      name: 'Loreal',
      description: 'Loreal',
      address: 'Sài gòn, Việt Nam',
      color: '#C6EBD3',
      categoryType: CategoryType.brand,
      metadata: {
        taxCode: '0402216122',
        contactName: 'Bá Thanh Tùng',
        contactPhone: '0965899888',
        contactEmail: 'batung@gmail.com',
        address: '13A-13B, đường Thống Nhất, Phường Bình Thọ, Tp. Thủ Đức',
      },
    },
  ];

  const listCategories = [
    branchCategories,
    departmentCategories,
    titleCategories,
    productServiceCategories,
    paymentMethodCategories,
    groupCategories,
    uomCategories,
    warehouseCategories,
    exportTypeCategories,
    // stockZoneCategories,
    importTypeCategories,
    brandCategories,
    dosageCategories,
    routineCategories,
    productPathologyCategories,
    productBenefitCategories,
    productDistributionChannelCategories,
    productActiveIngredientCategories,
    productConsumerUnitCategories,
  ];

  let total = 0;

  for (const categories of listCategories) {
    console.log(`Seeding ${categories[0].categoryType} categories...`);

    for (const category of categories) {
      const isExist = await prisma.cateServiceCategory.findFirst({
        where: {
          name: category.name,
          categoryType: category.categoryType,
        },
      });

      if (isExist) {
        await prisma.cateServiceCategory.updateMany({
          where: {
            name: category.name,
            categoryType: category.categoryType,
          },
          data: {
            ...category,
          }
        })
        console.log(`Update category ${category.name}.`);
        continue
      }

      await prisma.cateServiceCategory.create({
        data: category,
      });
    }

    // const createdCategories = await prisma.cateServiceCategory.createMany({
    //   data: categories,
    //   skipDuplicates: true,
    // });

    // total = total + createdCategories.count;
    // console.log(`Seeding ${createdCategories.count} categories of ${categories[0].categoryType} completed.`);
  }

  const warehouseCategorieValues = await prisma.cateServiceCategory.findMany({
    where: {
      categoryType: CategoryType.warehouse,
    },
  });
  let totalStockZone = 0;
  for (const warehouse of warehouseCategorieValues) {
    const stockZoneData = stockZoneCategories.map((stockZone) => ({
      ...stockZone,
      metadata: {
        isSaleArea: stockZone.metadata.isSaleArea,
        warehouseId: warehouse.id,
      }
    }));

    for (const stockZone of stockZoneData) {
      const isExist = await prisma.cateServiceCategory.findMany({
        where: {
          name: stockZone.name,
          categoryType: stockZone.categoryType,
        },
      });


      // @ts-ignore
      const isExistence = isExist.find((item) => item.metadata.warehouseId === warehouse.id);

      if (isExist && typeof isExistence !== 'undefined') {
        console.log(`Category ${stockZone.name} is already exist.`);
        continue
      }

      await prisma.cateServiceCategory.create({
        data: stockZone,
      });

      console.log(`Category ${stockZone.name} is created.`);
    }
    totalStockZone = totalStockZone + stockZoneData.length;
  }

  console.log(`Seeding ${totalStockZone} categories of ${CategoryType.stock_zone} completed.`);
  console.log(`Seeding ${total + totalStockZone} Categories completed.`);
}

async function syncCategories() {
  const listServiceCategory = [
    { prisma: prisma.authServiceCategory, model: 'auth' },
    { prisma: prisma.scheduleServiceCategory, model: 'schedule' },
    { prisma: prisma.customerServiceCategory, model: 'customer' },
    { prisma: prisma.productServiceCategory, model: 'product' },
    { prisma: prisma.orderServiceCategory, model: 'order' },
    { prisma: prisma.warehouseServiceCategory, model: 'warehouse' },
    { prisma: prisma.clinicServiceCategory, model: 'clinic' },
    { prisma: prisma.callServiceCategory, model: 'call' },
    { prisma: prisma.complaintServiceCategory, model: 'complaint' },
    { prisma: prisma.reportServiceCategory, model: 'report' },
    { prisma: prisma.promotionServiceCategory, model: 'promotion' },
    { prisma: prisma.purchasingServiceCategory, model: 'purchasing' },
    { prisma: prisma.notificationServiceCategory, model: 'notification' },
    { prisma: prisma.formServiceCategory, model: 'form' },
    { prisma: prisma.integrationServiceCategory, model: 'integration' },
    { prisma: prisma.leadServiceCategory, model: 'lead' },
  ];

  const categoriesFromCategoryService = await prisma.cateServiceCategory.findMany();

  let total = 0;

  await Promise.all(
    listServiceCategory.map(async (serviceCategory: any) => {
      // Clean up data
      const categoriesToCreate = categoriesFromCategoryService.map((category: any) => {
        // delete category.isDefault;
        return category;
      })

      for (const category of categoriesToCreate) {
        const isExist = await serviceCategory.prisma.findFirst({
          where: {
            id: category.id,
          },
        });

        if (isExist) {
          await serviceCategory.prisma.updateMany({
            where: {
              id: category.id,
            },
            data: {
              ...category,
            }
          })
          console.log(`Update category ${category.name} of ${serviceCategory.model} module.`);
          continue
        }

        await serviceCategory.prisma.create({
          data: category,
        });
      }

      console.log(`Sync categories to ${serviceCategory.model} completed.`);

    }),
  );

  console.log(`Sync categories completed.`);
}

async function main() {
  // await createCategories();
  await syncCategories();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
