import { PrismaClient } from '@prisma/client';
import { FieldType, FormType } from '../src/database/kysely/enums';

const prisma = new PrismaClient();

async function createCheckupResultForms() {
	const allergyField = await prisma.formServiceField.findFirst({
		where: {
			label: 'Từng bị dị ứng, kích ứng (Thuốc/sản phẩm/thức ăn)',
			form: {
				type: FormType.INFORMATION_COLLECTION_V2,
			},
			isActive: true,
		},

	})

	const productField = await prisma.formServiceField.findFirst({
		where: {
			label: 'Loại sản phẩm',
			form: {
				type: FormType.INFORMATION_COLLECTION_V2,
			},
			isActive: true,
		},
	})

	const morningField = await prisma.formServiceField.findFirst({
		where: {
			label: 'Thứ tự chăm sóc da ban ngày',
			form: {
				type: FormType.INFORMATION_COLLECTION_V2,
			},
			isActive: true,
		},
	})

	const eveningField = await prisma.formServiceField.findFirst({
		where: {
			label: 'Thứ tự chăm sóc da ban đêm',
			form: {
				type: FormType.INFORMATION_COLLECTION_V2,
			},
			isActive: true,
		},
	})

	const forms = [
		{
			"platformId": 1,
			"index": 1,
			"name": "Bác sĩ đánh giá tình trạng da",
			"type": FormType.CHECKUP_RESULT_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Loại da",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Da nhờn",
							"Da rất nhờn",
							"Da hỗn hợp thiên dầu",
							"Da hỗn hợp thiên khô",
							"Da hỗn hợp",
							"Da khô",
							"Da rất khô",
							"Da thường",
							"Da nhạy cảm"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 1,
					"label": "Tình trạng mụn",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Mụn viêm/ nang",
							"Mụn viêm cồi trắng",
							"Mụn cồi đen",
							"Mụn nhân đóng/ mụn ẩn dưới da",
							"Thâm mụn",
							"Microcomedone (Nhân mụn siêu nhỏ)"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Độ nhạy cảm",
					"type": FieldType.MULTI_SELECT,

					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Da dễ nhạy cảm",
							"Da ít nhạy cảm",
							"Da khỏe"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Mức độ mụn",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Mức độ nhẹ",
							"Mức độ trung bình",
							"Mức độ nặng"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Sắc tố da",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Dễ tăng sắc tố",
							"Ít tăng sắc tố",
							"Hồng ban (do mụn)"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Tình trạng sẹo",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Sẹo chân đá nhọn (Ice pick scar)",
							"Sẹo lòng chảo (Rolling scar)",
							"Sẹo hình hộp (Box scar)",
							"Sẹo hỗn hợp"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Thể tai biến da do corticoid",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Cấp tính",
							"Mãn tính",
							"Cấp tính đi kèm mãn tính"
						]
					},
					"isActive": true
				},




				{
					"platformId": 1,
					"index": 4,
					"label": "Tình trạng da khác cần quan tâm",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
						"options": [

						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Biểu hiện tai biến corticoid",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Ngứa",
							"Khô da bong tróc",
							"Nhạy cảm thể hồng ban",
							"Hồng ban phù nề",
							"Phát ban mụn trứng cá",
							"Thể mụn mủ (thể cai)",
							"Teo da",
							"Giãn mạch"
						]
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 2,
			"name": "Bác sĩ đánh giá nguyên nhân",
			"type": FormType.CHECKUP_RESULT_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Các yếu tố gây mụn",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Tuổi dậy thì",
							"Mụn nội tiết",
							"Cơ địa da nhờn nhiều",
							"Da tăng tiết bã nhờn quá mức",
							"Nghề nghiệp, môi trường làm việc nóng ấm, bụi bẩn,...",
							"Căng thẳng, Stress",
							"Thức khuya",
							"Sử dụng sản phẩm có chứa corticoid",
							"Sử dụng thuốc/ TPCN/ Mỹ phẩm sinh mụn",
							"Chế độ ăn liên quan đến phát sinh mụn",
							"Chăm sóc da chưa đúng cách",
							"Thói quen sờ, cạy, nặn mụn"
						]
					},
					"isActive": true
				}
			]
		},
		{
			"platformId": 1,
			"index": 3,
			"name": "Bác sĩ tư vấn chăm sóc da tại nhà",
			"type": FormType.CHECKUP_RESULT_V2,
			"metadata": {
				"buttonAddText": "Thêm loại sản phẩm khác",
			},
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Loại sản phẩm",
					"type": FieldType.GROUP_ITEMS,
					"metadata": {
						"linkFieldId": productField?.id,
						"linkFormId": productField?.formId,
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
										"Nước cân bằng/Toner",
										"Sản phẩm trị mụn",
										"Sản phẩm trị thâm",
										"Sản phẩm dưỡng ẩm",
										"Sản phẩm dưỡng trắng da",
										"Kem chống nắng",
										"Trang điểm",
										"Khác"
									],
									"required": false,
									"isPrint": true,
								},
							},
							{
								"index": 1,
								"label": "Tên sản phẩm",
								"type": FieldType.TEXT,
								"metadata": {
									"placeholder": "Nhập tên sản phẩm",
									"required": false,
									"isPrint": true,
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
								"platformId": 1,
								"index": 4,
								"label": "Cảm nhận",
								"type": FieldType.MULTI_SELECT,
								"metadata": {
									"placeholder": "Chọn",
									"required": false,
									"options": [
										"Da sạch thoáng, dễ chịu",
										"Da bị khô căng hoặc châm chích nhẹ",
										"Da vẫn còn cảm giác nhờn/chưa đủ sạch",
										"Cay mắt khi sử dụng",
										"Da bị châm chích, nóng, đỏ",
										"Da bị lên mụn hoặc kích ứng",
									],
									"groupedOptions": [
										[
											"Da sạch thoáng, dễ chịu",
											"Da bị khô căng hoặc châm chích nhẹ",
											"Da vẫn còn cảm giác nhờn/chưa đủ sạch",
											"Cay mắt khi sử dụng",
											"Da bị châm chích, nóng, đỏ",
											"Da bị lên mụn hoặc kích ứng",
										],
										[
											"Da sạch, ẩm và dễ chịu",
											"Da sạch, nhưng hơi căng khô sau khi rửa",
											"Cảm giác chưa đủ sạch, vẫn còn nhờn",
											"Da bị châm chích, nóng, đỏ",
											"Da bị lên mụn sau khi dùng",
										],
										[
											"Da mịn hơn sau khi dùng",
											"Da hơi đỏ hoặc rát nhẹ",
											"Không thấy khác biệt rõ",
											"Da bị lên mụn hoặc kích ứng"
										],
										[
											"Da ẩm, mềm mượt và dễ chịu sau khi đắp",
											"Da giảm đỏ, dịu da, giảm nhờn",
											"Da không thay đổi rõ rệt sau khi dùng",
											"Da bị châm chích, nóng, đỏ",
											"Da bị lên mụn sau khi dùng"
										],
										[
											"Da ẩm nhẹ, dễ chịu và thấm nhanh",
											"Da châm chích hoặc rát nhẹ khi thoa",
											"Không thấy tác dụng rõ rệt",
											"Da bị châm chích, nóng, đỏ",
											"Da bị lên mụn sau khi dùng"
										],
										[
											"Mụn khô nhanh, giảm sưng viêm",
											"Da bị bong tróc hoặc khô rát",
											"Hiệu quả chậm",
											"Không thấy hiệu quả",
											"Da bị kích ứng hoặc lên mụn"
										],
										[
											"Giảm thâm, da đều màu hơn",
											"Hiệu quả giảm thâm chậm",
											"Không có hiệu quả",
											"Da bị châm chích, nóng, đỏ",
											"Da bị lên mụn sau khi dùng"
										],
										[
											"Da đủ ẩm, không có cảm giác bí da",
											"Cảm giác không đủ ẩm, da vẫn hơi khô",
											"Cảm giác nhờn dính hoặc nặng mặt sau dùng",
											"Da bị châm chích, nóng, đỏ",
											"Da bị lên mụn sau khi dùng"
										],
										[
											"Da sáng, mịn hơn sau khi dùng",
											"Chưa thấy rõ hiệu quả",
											"Da bị châm chích, nóng, đỏ ",
											"Da bị lên mụn sau khi dùng",
											"Da sạm hơn sau khi dùng"
										],
										[
											"Nhanh thấm, thoáng nhẹ, không gây mụn",
											"Gây nặng mặt, bí da hoặc bóng dầu",
											"Da bị châm chích, nóng, đỏ",
											"Da bị lên mụn sau khi dùng",
											"Làm xỉn màu da, lớp finish không đẹp",
											"Hiệu quả chống nắng chưa được tốt"
										],
										[],
										[],
									]
								},
								"isActive": true
							},
							{
								"index": 5,
								"label": "Lời khuyên bác sĩ",
								"type": FieldType.MULTI_SELECT,
								"metadata": {
									"placeholder": "Chọn",
									"options": [
										"Ngưng sử dụng",
										"Tạm ngưng sử dụng",
										"Tiếp tục sử dụng",
										"Tiếp tục sử dụng, khi hết thì chọn sản phẩm khác phù hợp hơn",
										"Hạn chế, chỉ sử dụng khi thực sự cần thiết",
										"Khi tái khám mang theo sản phẩm để BS đánh giá",
										"Cẩn sử dụng"
									],
									"required": false,
									"isPrint": true,
								},
							},
							{
								"platformId": 1,
								"index": 6,
								"label": "Ghi chú",
								"type": FieldType.TEXT,
								"metadata": {
									"placeholder": "Nhập",
									"required": false,
									"isPrint": true,
								},
								"isActive": true
							},
						],
						"isActive": true
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Thứ tự chăm sóc da ban ngày",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"hiddenInPrint": true,
						"linkFieldId": morningField?.id,
						"linkFormId": morningField?.formId,
						"options": [
							"Tẩy trang",
							"Sữa rửa mặt",
							"Tẩy tế bào chết",
							"Mặt nạ",
							"Nước cân bằng/Toner",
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
					"index": 3,
					"label": "Thứ tự chăm sóc da ban ngày cần điều chỉnh",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Tẩy trang",
							"Sữa rửa mặt",
							"Tẩy tế bào chết",
							"Mặt nạ",
							"Nước cân bằng/Toner",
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
						"hiddenInPrint": true,
						"linkFieldId": eveningField?.id,
						"linkFormId": eveningField?.formId,
						"options": [
							"Tẩy trang",
							"Sữa rửa mặt",
							"Tẩy tế bào chết",
							"Mặt nạ",
							"Nước cân bằng/Toner",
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
					"index": 5,
					"label": "Thứ tự chăm sóc da ban đêm cần điều chỉnh",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Tẩy trang",
							"Sữa rửa mặt",
							"Tẩy tế bào chết",
							"Mặt nạ",
							"Nước cân bằng/Toner",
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
			"index": 4,
			"name": "Kế hoạch điều trị đã thống nhất với khách hàng tại O2 SKIN",
			"type": FormType.CHECKUP_RESULT_V2,
			"metadata": {
			},
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Chỉ định: Điều trị ưu tiên",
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
						],
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Chỉ định: Điều trị song song",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"hiddenInPrint": true,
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
					"label": "Thời gian điều trị dự kiến",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'1-2 tháng',
							'≥ 2 tháng',
							'≥ 3 tháng',
							'≥ 4 tháng',
							'≥ 5 tháng',
							'≥ 6 tháng',
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Trong số tháng đầu tiên",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Tần suất tái khám",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"hiddenInPrint": true,
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'1 tuần/ lần',
							'2 tuần/ lần',
							'1 tháng/ lần',
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Từ tháng thứ",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Tần suất tái khám",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"hiddenInPrint": true,
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'1 tuần/ lần',
							'2 tuần/ lần',
							'1 tháng/ lần',
						],
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "Tần suất tái khám sau khi điều trị thành công",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'2 tuần/lần',
							'1 tháng/lần'
						],
						"note": "\"Trên đây là phác đồ điều trị dự kiến, liệu trình có thể thay đổi tùy theo mức độ đáp ứng và sự tuân thủ điều trị của mỗi cá nhân\""
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 7,
					"label": "Thời gian điều trị của bạn có thể kéo dài hơn hoặc dễ bị tái phát sau điều trị vì:",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Cơ địa nhạy cảm',
							'Không muốn điều trị kết hợp thuốc uống',
							'Nền da yếu do tai biến corticoid',
							'Mụn nặng',
							'Mụn khó (nền da yếu, có yếu tố tâm lý, đặc thù công việc ảnh hưởng nhiều'
						],
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 8,
					"label": "Bác sĩ đã tư vấn cho khách hàng hiểu rõ cần kiên trì và tái khám đúng hẹn",
					"type": FieldType.CHECKBOX,
					"metadata": {
						"note": "Lưu ý: Sau khi điều trị mụn thành công, khách hàng cần gặp Bác sĩ để được hướng dẫn giải pháp duy trì kết quả điều trị tại nhà và kiểm soát các yếu tố nguy cơ tránh mụn tái phát.",

					},
					"isActive": true
				},
			]
		},
	]

	const formQuery = await prisma.formServiceForm.findMany({
		where: {
			platformId: 1,
			type: FormType.CHECKUP_RESULT_V2
		}
	});

	const checkDeletedForms = formQuery.filter((form) => !forms.find((f) => f.name === form.name));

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

	for (const form of forms) {
		const { fields, ...formInfo } = form;

		const existedForm = await prisma.formServiceForm.findFirst({
			where: {
				platformId: 1,
				type: FormType.CHECKUP_RESULT_V2,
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

async function updateInformationCollectionFields() {
	const checkupFields = await prisma.formServiceField.findMany({
		where: {
			platformId: 1,
			form: {
				type: FormType.CHECKUP_RESULT_V2
			}
		},

	})

	const newMetadata = checkupFields.filter((field) => (field.metadata as { linkFieldId: number })?.linkFieldId).map((field) => ({
		fieldId: (field.metadata as { linkFieldId: number })?.linkFieldId,
		metadata: {
			linkFormId: field.formId,
			linkFieldId: field.id,
		}
	}))

	const promises = newMetadata.map(async (one) => {
		const found = await prisma.formServiceField.findFirst({
			where: {
				platformId: 1,
				id: one.fieldId
			}
		})

		return prisma.formServiceField.update({
			where: {
				platformId: 1,
				id: one.fieldId
			},
			data: {
				metadata: {
					...found?.metadata as object,
					...one.metadata
				}
			}
		})
	})

	await Promise.all(promises)

	const acneCausingFactorsField = await prisma.formServiceField.findFirst({
		where: {
			label: 'Các yếu tố gây mụn',
			form: {
				type: FormType.CHECKUP_RESULT_V2,
				isActive: true
			},
			isActive: true,
		},
	})

	if (acneCausingFactorsField) {
		const fieldsToUpdate = await prisma.formServiceField.findMany({
			where: {
				label: 'Loại yếu tố',
				isActive: true,
				form: {
					isActive: true,
					type: FormType.INFORMATION_COLLECTION_V2
				}
			},
			select: {
				id: true,
				metadata: true,
			}
		})

		if (fieldsToUpdate.length > 0) {
			await prisma.$transaction(
				fieldsToUpdate.map(field =>
					prisma.formServiceField.update({
						where: { id: field.id },
						data: {
							metadata: {
								...(field.metadata as object || {}),
								linkFieldId: acneCausingFactorsField.id,
							},
						},
					})
				)
			)
		}
	}
}

async function main() {
	await createCheckupResultForms();
	await updateInformationCollectionFields();
}

main()
	.catch((e) => {
		throw e;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});