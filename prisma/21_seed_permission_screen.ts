import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
	await prisma.authServicePermission.updateMany({
		data: {
			screen: `Cài đặt,Điều phối,Khách hàng,Giao dịch điểm loyalty,Lịch hẹn,
            Đơn bán hàng,Đơn trả hàng,Tồn kho,Yêu cầu nhập kho,Xác nhận nhập kho,
            Yêu cầu xuất kho,Xác nhận xuất kho,Chuyển hàng giữa các kho,Chuyển hàng giữa khu vực,
            Danh sách sản phẩm,Thiết lập giá bán,Thiết lập hoa hồng,Thiết lập điểm loyalty,Lịch làm việc,Nhân viên,Danh sách quyền,
            Cài đặt đơn vị tính,Cài đặt đơn vị sử dụng,Cài đặt thương hiệu,Cài đặt khu vực kho,
            Cài đặt chức danh được phân công,Cài đặt nhóm khách hàng`,
		},
		where: {
			code: 'GET_CATEGORIES',
		},
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: `Cài đặt,Cài đặt đơn vị tính,Cài đặt đơn vị sử dụng,Cài đặt thương hiệu,Cài đặt khu vực kho,Cài đặt nhóm khách hàng`,
		},
		where: {
			code: 'CREATE_CATEGORY',
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: `Cài đặt,Cài đặt đơn vị tính,Cài đặt đơn vị sử dụng,Cài đặt thương hiệu,Cài đặt khu vực kho,Cài đặt nhóm khách hàng`,
		},
		where: {
			code: 'UPDATE_CATEGORY',
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: `Cài đặt,Cài đặt đơn vị tính,Cài đặt đơn vị sử dụng,Cài đặt thương hiệu,Cài đặt khu vực kho`,
		},
		where: {
			code: 'GET_CATEGORY',
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Khách hàng,Đơn bán hàng,Đơn trả hàng,Lịch hẹn,Phòng khám',
		},
		where: {
			code: {
				in: [
					'GET_CUSTOMERS',
				],
			},
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Khách hàng',
		},
		where: {
			code: {
				in: [
					'CREATE_CUSTOMER', 'UPDATE_CUSTOMER', 'EXPORT_CUSTOMERS', 'UPDATE_CUSTOMER_CREATOR',
				],
			}
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Khách hàng,Mô tả khách hàng',
		},
		where: {
			code: {
				in: [
					'CREATE_CUSTOMER_NOTE', 'UPDATE_CUSTOMER_NOTE'
				]
			}
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Khách hàng,Chi tiết khách hàng',
		},
		where: {
			code: 'GET_CUSTOMER'
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Giao dịch điểm loyalty',
		},
		where: {
			code: {
				in: [
					'GET_LOYALTY_POINT', 'GET_LOYALTY_POINTS', 'CREATE_LOYALTY_POINT',
					'UPDATE_LOYALTY_POINT', 'EXPORT_LOYALTY_POINTS', 'GET_CUSTOMER_LOYALTY_POINT_TRANSACTIONS',
				],
			}
		},
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Lịch hẹn',
		},
		where: {
			code: {
				in: [
					'BFF_GET_APPOINTMENTS', 'BFF_GET_ALL_APPOINTMENT', 'GET_APPOINTMENT_SUMMARY', 'BFF_GET_MY_APPOINTMENT',
					'GET_APPOINTMENT', 'GET_APPOINTMENTS', 'CREATE_APPOINTMENT', 'UPDATE_APPOINTMENT', 'GET_MY_APPOINTMENTS',
					'CREATE_APPOINTMENT_SETTING', 'UPDATE_APPOINTMENT_SETTING', 'GET_APPOINTMENT_SETTINGS',
					'BFF_GET_SLOT_SETTINGS',
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Đơn bán hàng,Đơn trả hàng',
		},
		where: {
			code: {
				in: ['GET_ORDER', 'GET_ORDERS', 'CREATE_ORDER', 'UPDATE_ORDER', 'EXPORT_ORDERS', 'CREATE_ORDER_WITH_PROMOTION'],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Danh sách sản phẩm,Thiết lập giá bán,Thiết lập hoa hồng,Thiết lập điểm loyalty,Đơn bán hàng,Đơn trả hàng,Yêu cầu nhập kho',
		},
		where: {
			code: 'GET_PRODUCTS'
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Danh sách sản phẩm',
		},
		where: {
			code: {
				in: ['CREATE_PRODUCT', 'UPDATE_PRODUCT', 'EXPORT_PRODUCTS'],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Danh mục sản phẩm',
		},
		where: {
			code: {
				in: [
					'GET_PRODUCT_CATEGORIES', 'CREATE_PRODUCT_CATEGORY', 'UPDATE_PRODUCT_CATEGORY',
				],
			}
		}
	})


	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Thiết lập giá bán',
		},
		where: {
			code: {
				in: [
					'GET_PRODUCT_PRICE', 'GET_PRODUCT_PRICES', 'CREATE_PRODUCT_PRICE',
					'UPDATE_PRODUCT_PRICE', 'EXPORT_PRODUCT_PRICES',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Thiết lập hoa hồng',
		},
		where: {
			code: {
				in: [
					'GET_COMMISSION', 'GET_COMMISSIONS', 'CREATE_COMMISSION',
					'UPDATE_COMMISSION', 'EXPORT_COMMISSIONS',
					'BFF_GET_PRODUCT_COMMISSIONS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Thiết lập điểm loyalty',
		},
		where: {
			code: {
				in: [
					'GET_LOYALTY_POINT', 'GET_LOYALTY_POINTS', 'CREATE_LOYALTY_POINT',
					'EXPORT_LOYALTY_POINTS', 'UPDATE_LOYALTY_POINT',
					'BFF_GET_PRODUCT_LOYALTY_POINTS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Tồn kho,Mã vạch',
		},
		where: {
			code: 'GET_BARCODES',
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Tồn kho',
		},
		where: {
			code: {
				in: ['EXPORT_PRODUCT_STOCKS', 'BFF_GET_INVENTORY'],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Mã vạch',
		},
		where: {
			code: {
				in: [
					'GET_BARCODE', 'CREATE_BARCODE', 'UPDATE_BARCODE', 'EXPORT_BARCODES',
					'BFF_GET_BARCODES',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Yêu cầu nhập kho',
		},
		where: {
			code: {
				in: [
					'GET_IMPORT_REQUESTS', 'GET_IMPORT_REQUEST', 'CREATE_IMPORT_REQUEST',
					'UPDATE_IMPORT_REQUEST', 'EXPORT_IMPORT_REQUESTS',
					'BFF_GET_IMPORT_REQUESTS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Xác nhận nhập kho',
		},
		where: {
			code: {
				in: [
					'GET_IMPORT_TRANSACTION', 'GET_IMPORT_TRANSACTIONS', 'CREATE_IMPORT_TRANSACTION',
					'CANCEL_EXPORT_TRANSACTION', 'EXPORT_IMPORT_TRANSACTIONS', 'BFF_GET_IMPORT_TRANSACTIONS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Yêu cầu xuất kho',
		},
		where: {
			code: {
				in: [
					'GET_EXPORT_REQUESTS', 'GET_EXPORT_REQUEST', 'CREATE_EXPORT_REQUEST',
					'UPDATE_EXPORT_REQUEST', 'EXPORT_EXPORT_REQUESTS', 'BFF_GET_EXPORT_REQUESTS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Xác nhận xuất kho,Xác nhận nhập kho',
		},
		where: {
			code: 'GET_BARCODE_STOCKS'
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Xác nhận xuất kho',
		},
		where: {
			code: {
				in: [
					'GET_EXPORT_TRANSACTION', 'GET_EXPORT_TRANSACTIONS',
					'CREATE_EXPORT_TRANSACTION', 'EXPORT_EXPORT_TRANSACTIONS',
					'BFF_GET_EXPORT_TRANSACTIONS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Chuyển hàng giữa các kho',
		},
		where: {
			code: {
				in: [
					'CREATE_WAREHOUSE_TRANSFER', 'GET_WAREHOUSE_TRANSFERS', 'GET_WAREHOUSE_TRANSFER',
					'CANCEL_WAREHOUSE_TRANSFER', 'BFF_GET_WAREHOUSE_TRANSFERS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Tồn kho,Chuyển hàng giữa các kho,Chuyển hàng giữa khu vực',
		},
		where: {
			code: 'GET_PRODUCT_STOCKS'
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Chuyển hàng giữa khu vực',
		},
		where: {
			code: {
				in: [
					'GET_ZONE_TRANSFER', 'GET_ZONE_TRANSFERS', 'CREATE_ZONE_TRANSFER', 'EXPORT_ZONE_TRANSFERS',
					'BFF_GET_ZONE_TRANSFERS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Kiểm kho',
		},
		where: {
			code: {
				in: [],
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Lịch làm việc',
		},
		where: {
			code: {
				in: [
					'GET_WORK_SCHEDULES', 'TOGGLE_WORK_SCHEDULE',
					'BFF_GET_WORK_SCHEDULES',
				],
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Nhân viên,Cài đặt hàng chờ',
		},
		where: {
			code: 'GET_USERS'
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Nhân viên',
		},
		where: {
			code: {
				in: [
					'GET_USER', 'CREATE_USER',
					'UPDATE_USER', 'DELETE_USER', 'EXPORT_USERS',
					'BFF_GET_USERS',
				],
			}
		}
	})


	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Nhóm quyền',
		},
		where: {
			code: {
				in: [
					'GET_ROLE', 'GET_ROLES', 'CREATE_ROLE',
					'UPDATE_ROLE', 'DELETE_ROLE', 'GET_PERMISSIONS', 'GET_SCREENS',
					'BFF_GET_ROLES',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Danh sách quyền',
		},
		where: {
			code: {
				in: ['GET_PERMISSIONS', 'BFF_GET_PERMISSIONS'],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Nhân viên',
		},
		where: {
			code: {
				in: [
					'GET_USER', 'CREATE_USER', 'UPDATE_USER',
					'DELETE_USER', 'EXPORT_USERS',
				],
			}
		},
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt',
		},
		where: {
			code: {
				in: ['BFF_GET_SETTINGS'],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Lịch sử cuộc gọi',
		},
		where: {
			code: {
				in: [
					'GET_CALL_LOGS', 'CREATE_CALL_LOG', 'UPDATE_CALL_LOG',
					'BFF_GET_CALL_LOGS', 'EXPORT_CALL_LOGS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cuộc gọi cần thực hiện',
		},
		where: {
			code: {
				in: [
					'GET_CALL_TASKS', 'CREATE_CALL_TASK', 'BFF_GET_CALL_TASKS',
					'EXPORT_CALL_TASKS'
				],
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cuộc gọi cần thực hiện,Cài đặt kết quả cuộc gọi',
		},
		where: {
			code: 'GET_CALL_RESULTS',
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt kết quả cuộc gọi',
		},
		where: {
			code: {
				in: [
					'UPDATE_CALL_RESULT', 'CREATE_CALL_RESULT',
					'BFF_CALL_RESULTS',
				],
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt chức danh được phân công',
		},
		where: {
			code: {
				in: [
					'GET_ASSIGNED_TITLES', 'CREATE_ASSIGNED_TITLE', 'UPDATE_ASSIGNED_TITLE',
					'BFF_ASSIGNED_TITLES',
				],
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Khiếu nại',
		},
		where: {
			code: {
				in: [
					'GET_COMPLAINT', 'GET_COMPLAINT', 'CREATE_COMPLAINT',
					'EXPORT_COMPLAINT', 'UPDATE_COMPLAINT',
					'BFF_GET_COMPLAINTS',
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Đánh giá',
		},
		where: {
			code: {
				in: [
					'GET_REVIEWS', 'BFF_GET_REVIEWS', 'BFF_GET_ALL_REVIEWS', 'BFF_GET_MY_REVIEWS'
				],
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt hàng chờ',
		},
		where: {
			code: {
				in: [
					'BFF_GET_QUEUES', 'CREATE_QUEUE', 'UPDATE_QUEUE', 'GET_QUEUES', 'GET_QUEUE'
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt loại hàng chờ',
		},
		where: {
			code: {
				in: [
					'BFF_GET_QUEUE_TYPES', 'CREATE_QUEUE_TYPE', 'UPDATE_QUEUE_TYPE', 'GET_QUEUE_TYPE'
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt loại hàng chờ,Cài đặt hàng chờ',
		},
		where: {
			code: 'GET_QUEUE_TYPES'
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt lượt khám ưu tiên',
		},
		where: {
			code: {
				in: [
					'BFF_PRIORITIZED_CHECKUP_COUNTS', 'GET_PRIORITIZED_CHECKUP_COUNTS', 'GET_PRIORITIZED_CHECKUP_COUNT', 'CREATE_PRIORITIZED_CHECKUP_COUNT', 'UPDATE_PRIORITIZED_CHECKUP_COUNT'
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt chức danh được đặt hẹn',
		},
		where: {
			code: {
				in: [
					'BFF_APPOINTMENT_SETTINGS', 'GET_APPOINTMENT_SETTINGS', 'CREATE_APPOINTMENT_SETTING', 'UPDATE_APPOINTMENT_SETTING'
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt loại dịch vụ được đặt hẹn',
		},
		where: {
			code: {
				in: [
					'BFF_APPOINTMENT_PRODUCT_SERVICE_SETTINGS', 'GET_APPOINTMENT_PRODUCT_SERVICE_SETTINGS', 'CREATE_APPOINTMENT_PRODUCT_SERVICE_SETTING', 'UPDATE_APPOINTMENT_PRODUCT_SERVICE_SETTING'
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt đơn vị tính',
		},
		where: {
			code: 'BFF_PRODUCT_UNITS',
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt đơn vị sử dụng',
		},
		where: {
			code: 'BFF_PRODUCT_DOSAGE_UNITS'
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt thương hiệu',
		},
		where: {
			code: 'BFF_PRODUCT_BRANDS'
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt khu vực kho',
		},
		where: {
			code: 'BFF_STOCK_ZONES'
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt kết quả cuộc gọi',
		},
		where: {
			code: 'BFF_CALL_RESULTS'
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt chức danh được phân công',
		},
		where: {
			code: 'BFF_ASSIGNED_TITLES'
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt khung giờ làm việc',
		},
		where: {
			code: {
				in: [
					'BFF_WORK_SHIFTS', 'CREATE_WORK_SHIFT', 'UPDATE_WORK_SHIFT', 'GET_WORK_SHIFTS',
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Hàng chờ của tôi',
		},
		where: {
			code: {
				in: [
					'BFF_CREATE_ORDER_IN_MY_QUEUE',
				],
			},
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt hạng thẻ',
		},
		where: {
			code: {
				in: ['BFF_CUSTOMER_TIERS', 'CREATE_CUSTOMER_TIER', 'UPDATE_CUSTOMER_TIER']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cài đặt nhóm khách hàng',
		},
		where: {
			code: {
				in: ['BFF_CUSTOMER_GROUPS']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Ghi chú lượt đến',
		},
		where: {
			code: {
				in: ['CREATE_VISIT_NOTE', 'UPDATE_VISIT_NOTE', 'GET_VISIT_NOTES', 'DELETE_VISIT_NOTE', 'BFF_GET_ALL_VISIT_NOTES', 'BFF_GET_MY_VISIT_NOTES']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Báo cáo',
		},
		where: {
			code: {
				in: [
					'EXPORT_APPOINTMENT_REPORT', 'EXPORT_ARRIVAL_REPORT', 'EXPORT_CHECKUP_BOOK_REPORT', 'EXPORT_CHECKUP_REPORT',
					'EXPORT_CLINIC_USAGE_REPORT', 'EXPORT_COMMISSION_REVENUE_SALE_REPORT', 'EXPORT_CUSTOMER_BY_STAFF_ASSIGNMENT_REPORT',
					'EXPORT_CUSTOMER_BY_STAFF_ASSIGNMENT_REPORT', 'EXPORT_CUSTOMER_CHANNEL_REPORT', 'EXPORT_CUSTOMER_PER_STAFF_REPORT',
					'EXPORT_FIRST_ORDER_COMMISSIONS_REPORT', 'EXPORT_FIRST_VIP_PURCHASE_GROUP_REPORT',
					'EXPORT_GENERAL_PHARMACIST_REPORT',
					'EXPORT_KIOSK_VIET_EXPORT_REPORT', 'EXPORT_KIOSK_VIET_NEW_CUSTOMERS_REPORT', 'EXPORT_KIOSK_VIET_STOCKS_REPORT', 'EXPORT_MISA_REPORT',
					'EXPORT_MISA_1_REPORT', 'EXPORT_MISA_2_REPORT',
					'EXPORT_NEWLY_REFERRED_CUSTOMER_REPORT', 'EXPORT_NEW_CUSTOMER_REPORT', 'EXPORT_NEW_REFER_CUSTOMER_REPORT',
					'EXPORT_NEW_LEAD_REPORT',
					'EXPORT_OUTPATIENT_MEDICAL_RECORD_REPORT',
					'EXPORT_REPEATE_VIP_PURCHASE_GROUP_REPORT',
					'EXPORT_REVENUE_MEDICINE_REPORT', 'EXPORT_REVENUE_ORDER_REPORT', "EXPORT_REVENUE_PRODUCT_REPORT", 'EXPORT_REVENUE_PAYMENT_REPORT',
					'EXPORT_SERVED_STAFF_REPORT', 'EXPORT_STAFF_CLINIC_USAGE_REPORT',
					'EXPORT_STAFF_CLINIC_USAGE_REPORT',
					'EXPORT_STAFF_COMMISION_ORDER_GROUP_PRODUCT_REPORT',
					'EXPORT_STAFF_COMMISION_ORDER_GROUP_STAFF_REPORT',
					'EXPORT_STAFF_COMMISION_ORDER_REPORT',
					'EXPORT_USED_VIP_SERVICE_CUSTOMER_REPORT',
					'EXPORT_COMMISSION_REVENUE_NURSE_REPORT',
					'EXPORT_GENERAL_SALE_REPORT', 'EXPORT_WAREHOUSE_IMPORT_TRANSACTION_REPORT', 'EXPORT_WAREHOUSE_EXPORT_TRANSACTION_REPORT',
				]
			}
		}
	})

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Khuyến mãi',
		},
		where: {
			code: {
				in: ['GET_PROMOTIONS', 'GET_PROMOTION', 'CREATE_PROMOTION', 'UPDATE_PROMOTION', 'BFF_GET_PROMOTIONS']
			}
		}
	});


	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Hoa hồng của tôi',
		},
		where: {
			code: {
				in: [
					'VIEW_ALL_STAFF_REPORTS',
					'VIEW_CLINIC_USAGE_REPORT',
					'VIEW_STAFF_CLINIC_USAGE_REPORT',
					'VIEW_STAFF_COMMISSION_ORDER_GROUP_PRODUCT_REPORT',
					'VIEW_STAFF_COMMISSION_ORDER_GROUP_STAFF_REPORT',
					'VIEW_FIRST_ORDER_COMMISSIONS_REPORT',
					'VIEW_FIRST_VIP_PURCHASE_GROUP_REPORT',
					'VIEW_REPEAT_VIP_PURCHASE_GROUP_REPORT',
					'VIEW_GENERAL_PHARMACIST_REPORT',
					'VIEW_GENERAL_SALE_REPORT',
					'VIEW_COMMISSION_REVENUE_SALE_REPORT',
					'VIEW_COMMISSION_REVENUE_NURSE_REPORT',
					'VIEW_STAFF_COMMISSION_ORDER_REPORT',
					'BFF_GET_MY_REPORT'
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cấu hình lời dặn bác sĩ',
		},
		where: {
			code: {
				in: [
					'GET_DOCTOR_ADVICES', 'GET_DOCTOR_ADVICE', 'CREATE_DOCTOR_ADVICE', 'UPDATE_DOCTOR_ADVICE'
				]
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Ghi chú cuộc gọi',
		},
		where: {
			code: {
				in: ['GET_CALL_NOTES', 'GET_CALL_NOTE', 'CREATE_CALL_NOTE', 'UPDATE_CALL_NOTE']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Hạn mức tồn kho',
		},
		where: {
			code: {
				in: ['BFF_GET_STOCK_LIMITS', 'GET_STOCK_LIMITS']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Nhà cung cấp',
		},
		where: {
			code: {
				in: ['BFF_GET_SUPPLIERS', 'GET_SUPPLIERS', 'GET_SUPPLIER', 'CREATE_SUPPLIER', 'UPDATE_SUPPLIER']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Quản lý giá mua',
		},
		where: {
			code: {
				in: ['BFF_GET_PURCHASING_PRICES', 'GET_PURCHASING_PRICES', 'GET_PURCHASING_PRICE', 'CREATE_PURCHASING_PRICE', 'UPDATE_PURCHASING_PRICE', 'EXPORT_PURCHASING_PRICES']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Đơn mua hàng NCC',
		},
		where: {
			code: {
				in: ['BFF_GET_PURCHASING_ORDERS', 'GET_PURCHASING_ORDERS', 'GET_PURCHASING_ORDER', 'CREATE_PURCHASING_ORDER', 'UPDATE_PURCHASING_ORDER', 'EXPORT_PURCHASING_ORDERS']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Đơn mua hàng NCC',
		},
		where: {
			code: {
				in: ['BFF_GET_PURCHASING_ORDER_RETURNS', 'GET_PURCHASING_ORDERS', 'GET_PURCHASING_ORDER', 'CREATE_PURCHASING_ORDER', 'UPDATE_PURCHASING_ORDER', 'EXPORT_PURCHASING_ORDERS']
			}
		}
	});


	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Cấu hình hạn mức tồn kho',
		},
		where: {
			code: {
				in: ['GET_PURCHASING_CONFIGURATIONS', 'UPDATE_PURCHASING_CONFIGURATION']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Hàng chờ của tôi,Phòng khám',
		},
		where: {
			code: {
				in: [
					'COMPLETE_VISIT', 'REMOVE_ADDITIONAL_TAG', 'UPDATE_SERVICE_USAGE_CREATOR',
					'GET_TREATMENT_DOSES', 'CREATE_TREATMENT_DOSE', 'UPDATE_TREATMENT_DOSE', 'GET_TREATMENT_DOSE_LOGS',
				],
			},
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Khiếu nại',
		},
		where: {
			code: {
				in: [
					'GET_COMPLAINT', 'CREATE_COMPLAINT', 'UPDATE_COMPLAINT', 'EXPORT_COMPLAINT', 'BFF_GET_COMPLAINTS',
					'GET_COMPLAINT_INSTRUCTIONS', 'CREATE_COMPLAINT_INSTRUCTION', 'UPDATE_COMPLAINT_INSTRUCTION',
					'CREATE_COMPLAINT_LEVEL', 'UPDATE_COMPLAINT_LEVEL', 'GET_COMPLAINT_LEVEL',
					'CREATE_COMPLAINT_STATUS', 'UPDATE_COMPLAINT_STATUS', 'GET_COMPLAINT_STATUS',
					'CREATE_COMPLAINT_TITLE', 'UPDATE_COMPLAINT_TITLE', 'GET_COMPLAINT_TITLE',
					'CREATE_COMPLAINT_TOPIC', 'UPDATE_COMPLAINT_TOPIC', 'GET_COMPLAINT_TOPIC',
					'CREATE_COMPLAINT_CONTACT_SOURCE', 'UPDATE_COMPLAINT_CONTACT_SOURCE', 'GET_COMPLAINT_CONTACT_SOURCE',
					'CREATE_COMPLAINT_SCOPE', 'UPDATE_COMPLAINT_SCOPE', 'GET_COMPLAINT_SCOPE',
					'CREATE_COMPLAINT_GROUP_TOPIC', 'UPDATE_COMPLAINT_GROUP_TOPIC', 'GET_COMPLAINT_GROUP_TOPIC',
				],
			},
		},
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Báo cáo nhập xuất tồn',
		},
		where: {
			code: {
				in: ['BFF_GET_INVENTORY_REPORT', 'GET_INVENTORY_REPORT', 'GET_DETAIL_INVENTORY_REPORT', 'EXPORT_INVENTORY_REPORT']
			}
		}
	});

	await prisma.authServicePermission.updateMany({
		data: {
			screen: 'Báo cáo nhập xuất tồn',
		},
		where: {
			code: {
				in: [
					'CREATE_NOTIFICATION_TEMPLATE', 'UPDATE_NOTIFICATION_TEMPLATE', 'GET_NOTIFICATION_TEMPLATE', 'GET_NOTIFICATION_TEMPLATES',
					'BFF_GET_NOTIFICATION_TEMPLATES', 'GET_NOTIFICATION_TEMPLATE_PARAMS', 'BFF_GET_NOTIFICATION_HISTORIES',
				]
			}
		}
	});


	console.log('Seeding permission on screen completed.');
}

main()
	.catch((e) => {
		throw e;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});