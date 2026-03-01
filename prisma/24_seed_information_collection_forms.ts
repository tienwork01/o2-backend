import { CategoryType, PrismaClient } from '@prisma/client';
import { FieldType, FormType } from '../src/database/kysely/enums';
import { getCategories } from './helpers';

const prisma = new PrismaClient();

async function createInformationCollectionForms() {
	const affectingFactors = [
		'Môi trường làm việc',
		'Làm việc ngoài trời',
		'Thuốc/ TPCN đang dùng',
		'Làm việc ca đêm',
		'Thức khuya',
		'Căng thẳng, stress',
		'Hay sờ, cạy, nặn mụn',
		'Ít uống nước (ít hơn 2 lít/ ngày)',
		'Hay ăn đồ ăn cay, nóng/ đồ ngọt/ béo',
		'Kinh nguyệt không đều',
		'1 đợt kinh nguyệt kéo dài bao lâu?',
		'Đang dự định có thai',
		'Đang mang thai?',
		'Đang cho con bú?',
		'Bệnh lý kèm theo'
	];

	const informationCollectionForms = [
		{
			"platformId": 1,
			"index": 1,
			"name": "Chỉ số sinh hiệu",
			"type": FormType.INFORMATION_COLLECTION,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Nhịp thở",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 1,
					"label": "Nhiệt độ",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 1,
					"label": "Nhịp tim",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Huyết áp",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Cân nặng (kg)",
					"type": FieldType.NUMBER,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Chiều cao (cm)",
					"type": FieldType.NUMBER,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Mạch",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 2,
			"name": "Vấn đề mong muốn điều trị",
			"type": FormType.INFORMATION_COLLECTION,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Vùng điều trị",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Mặt',
							'Trên cơ thể: Từ cổ đến thắt lưng',
							'Các vùng khác'
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Ưu tiên điều trị số 1",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Mụn trứng cá',
							'Kiểm soát nhờn',
							'Phục hồi da yếu, nhạy cảm',
							'Thâm mụn',
							'Sẹo rỗ, sẹo mụn',
							'Lỗ chân lông to',
							'Chăm sóc trắng sáng, trẻ hoá làn da'
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Ưu tiên điều trị số 2",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Mụn trứng cá',
							'Kiểm soát nhờn',
							'Phục hồi da yếu, nhạy cảm',
							'Thâm mụn',
							'Sẹo rỗ, sẹo mụn',
							'Lỗ chân lông to',
							'Chăm sóc trắng sáng, trẻ hoá làn da'
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Ưu tiên điều trị số 3",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Mụn trứng cá',
							'Kiểm soát nhờn',
							'Phục hồi da yếu, nhạy cảm',
							'Thâm mụn',
							'Sẹo rỗ, sẹo mụn',
							'Lỗ chân lông to',
							'Chăm sóc trắng sáng, trẻ hoá làn da'
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Điều trị song song",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Mụn trứng cá',
							'Kiểm soát nhờn',
							'Phục hồi da yếu, nhạy cảm',
							'Thâm mụn',
							'Sẹo rỗ, sẹo mụn',
							'Lỗ chân lông to',
							'Chăm sóc trắng sáng, trẻ hoá làn da'
						]
					},
					"isActive": true
				}
			]
		},
		{
			"platformId": 1,
			"index": 3,
			"name": "Lịch sử điều trị",
			"type": FormType.INFORMATION_COLLECTION,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Thời gian bị mụn/sẹo",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Vì sao lần này quyết định đến O2Skin trị mụn",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Có thời điểm nổi mụn bất thường hoặc bùng phát mụn",
					"type": FieldType.CHECKBOX_TEXT,
					"metadata": {
						"placeholder": "Nhập nguyên nhân",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Tự điều trị tại nhà",
					"type": FieldType.CHECKBOX_TEXT,
					"metadata": {
						"placeholder": "Nhập ghi chú",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Chỉ đi lấy nhân mụn",
					"type": FieldType.CHECKBOX_TEXT,
					"metadata": {
						"placeholder": "Nhập ghi chú",
						"required": false,
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 4,
			"name": "Lịch sử điều trị ngoài",
			"type": FormType.INFORMATION_COLLECTION,
			"metadata": {
				"buttonAddText": "Thêm lịch sử điều trị ngoài",
			},
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Lịch sử điều trị ngoài",
					"type": FieldType.GROUP_ITEMS,
					"metadata": {
						"items": [
							{
								"index": 1,
								"label": "",
								"type": FieldType.SELECT,
								"metadata": {
									"placeholder": "Chọn lịch sử điều trị ngoài",
									"options": [
										"Spa/ TMV",
										"Bác sĩ da liễu",
										"Bệnh viện"
									],
									"required": false,
								},
							},
							{
								"index": 2,
								"label": "Thời gian điều trị",
								"type": FieldType.TEXT,
								"metadata": {
									"placeholder": "Nhập",
									"required": false,
								},
							},
							{
								"index": 3,
								"label": "Tên Spa/BV & phương pháp",
								"type": FieldType.TEXT,
								"metadata": {
									"placeholder": "Nhập",
									"required": false,
								},
							},
							{
								"index": 4,
								"label": "Nguyên nhân ngừng điều trị",
								"type": FieldType.TEMPLATE_TEXT,
								"metadata": {
									"placeholder": "Nhập",
									"options": [
										"Đã điều trị thành công nhưng bị tái phát mụn",
										"Chi phí điều trị cao",
										"Hiệu quả chậm",
										"Điều trị không hiệu quả",
										"Nhận thấy da đã cải thiện nên tự ngưng"
									],
									"required": false,
								},
							}
						],
						"isActive": true
					},
				},
			]
		},
		{
			"platformId": 1,
			"index": 5,
			"name": "Yếu tố ảnh hưởng",
			"type": FormType.INFORMATION_COLLECTION,
			"isActive": true,
			"fields": [
				...affectingFactors.map((factor, index) => ({
					"platformId": 1,
					"index": index + 1,
					"label": factor,
					"type": FieldType.CHECKBOX_TEXT,
					"metadata": {
						"placeholder": factor === 'Môi trường làm việc' ? "Chọn" : "Nhập ghi chú",
						"required": false,
						...(factor === 'Môi trường làm việc' && {
							"options": [
								"Môi trường làm việc máy lạnh",
								"Môi trường làm việc thoáng mát",
								"Môi trường làm việc nóng ẩm",
							]
						})
					},
					"isActive": true
				})),
			]
		},
		{
			"platformId": 1,
			"index": 6,
			"name": "Thói quen chăm sóc da tại nhà",
			"type": FormType.INFORMATION_COLLECTION,
			"metadata": {
				"buttonAddText": "Thêm loại sản phẩm khác",
			},
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Từng bị dị ứng, kích ứng (Thuốc/sản phẩm/thức ăn)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Loại sản phẩm",
					"type": FieldType.GROUP_ITEMS,
					"metadata": {
						"items": [
							{
								"index": 1,
								"label": "Loại sản phẩm",
								"type": FieldType.SELECT,
								"metadata": {
									"placeholder": "Chọn loại sản phẩm",
									"options": [
										"Tẩy trang",
										"Sữa rửa mặt",
										"Tẩy tế bào chết",
										"Mặt nạ",
										"Toner",
										"Sản phẩm trị mụn",
										"Sản phẩm trị thâm",
										"Sản phẩm dưỡng ẩm",
										"Sản phẩm dưỡng trắng da",
										"Kem chống nắng",
										"Trang điểm",
										"Khác"
									],
									"required": false,
								},
							},
							{
								"index": 1,
								"label": "Tên sản phẩm",
								"type": FieldType.TEXT,
								"metadata": {
									"placeholder": "Nhập tên sản phẩm",
									"required": false,
								},
							},
							{
								"index": 2,
								"label": "Cách dùng",
								"type": FieldType.TEXT,
								"metadata": {
									"placeholder": "Nhập",
									"required": false,
								},
							},
							{
								"index": 3,
								"label": "Thời gian dùng",
								"type": FieldType.TEXT,
								"metadata": {
									"placeholder": "Nhập",
									"required": false,
								},
							},
							{
								"index": 4,
								"label": "Cảm nhận",
								"type": FieldType.TEXT,
								"metadata": {
									"placeholder": "Nhập",
									"required": false,
								},
							},
						],
						"isActive": true
					},
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Thứ tự chăm sóc da ban ngày",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Tẩy trang",
							"Sữa rửa mặt",
							"Tẩy tế bào chết",
							"Mặt nạ",
							"Toner",
							"Sản phẩm trị mụn",
							"Sản phẩm trị thâm",
							"Sản phẩm dưỡng ẩm",
							"Sản phẩm dưỡng trắng da",
							"Kem chống nắng",
							"Trang điểm",
							"Khác"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Thứ tự chăm sóc da ban đêm",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Tẩy trang",
							"Sữa rửa mặt",
							"Tẩy tế bào chết",
							"Mặt nạ",
							"Toner",
							"Sản phẩm trị mụn",
							"Sản phẩm trị thâm",
							"Sản phẩm dưỡng ẩm",
							"Sản phẩm dưỡng trắng da",
							"Kem chống nắng",
							"Trang điểm",
							"Khác"
						]
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 7,
			"name": "Kỳ vọng của khách hàng",
			"type": FormType.INFORMATION_COLLECTION,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Thời gian để điều trị thành công",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 1,
					"label": "Kết quả mong muốn cuối cùng sau điều trị",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Tóm tắt",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 8,
			"name": "Kênh mua hàng mà khách hàng cảm thấy nhanh chóng và thuận tiện nhất",
			"type": FormType.INFORMATION_COLLECTION,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Mua trực tiếp",
					"type": FieldType.CHECKBOX,
					"metadata": {
						"isHiddenImportant": true
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Thương mại điện tử (Shopee, Lazada, Tiktok,...)",
					"type": FieldType.CHECKBOX,
					"metadata": {
						"isHiddenImportant": true
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Đặt hàng qua Website/ App",
					"type": FieldType.CHECKBOX,
					"metadata": {
						"isHiddenImportant": true
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Đặt hàng qua hotline/điện thoại",
					"type": FieldType.CHECKBOX,
					"metadata": {
						"isHiddenImportant": true
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Đặt hàng qua Zalo/Facebook ",
					"type": FieldType.CHECKBOX,
					"metadata": {
						"isHiddenImportant": true
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Lý do khác",
						"required": false,
					},
					"isActive": true
				},
			]
		},
	]

	const informationCollectionFormsQuery = await prisma.formServiceForm.findMany({
		where: {
			platformId: 1,
			type: FormType.INFORMATION_COLLECTION
		}
	});

	const checkDeletedForms = informationCollectionFormsQuery.filter((form) => !informationCollectionForms.find((f) => f.name === form.name));

	if (checkDeletedForms.length > 0) {
		await prisma.formServiceForm.updateMany({
			where: {
				id: {
					in: checkDeletedForms.map((form) => form.id)
				}
			},
			data: {
				isActive: false
			}
		});
	}

	for (const form of informationCollectionForms) {
		const { fields, ...formInfo } = form;

		const existedForm = await prisma.formServiceForm.findFirst({
			where: {
				platformId: 1,
				type: FormType.INFORMATION_COLLECTION,
				name: formInfo.name
			},
			include: {
				fields: true
			}
		});

		if (!existedForm) {
			const createdForm = await prisma.formServiceForm.create({
				data: {
					...formInfo,
					fields: {
						createMany: {
							data: fields
						}
					}
				}
			});

			console.log(`Created form: ${createdForm.name}`);
		} else {
			const updatedForm = await prisma.formServiceForm.update({
				where: {
					id: existedForm.id
				},
				data: {
					...formInfo,
				}
			});

			const existedFields = existedForm.fields.map((field) => field.id);

			await prisma.formServiceField.updateMany({
				where: {
					id: {
						in: existedFields
					}
				},
				data: {
					isActive: false
				}
			});

			await prisma.formServiceField.createMany({
				data: fields.map((field) => (
					{
						...field,
						formId: updatedForm.id
					}
				))
			});

			console.log(`Updated form: ${updatedForm.name}`);
		}
	}
}

async function main() {
	await createInformationCollectionForms();
}

main()
	.catch((e) => {
		throw e;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});