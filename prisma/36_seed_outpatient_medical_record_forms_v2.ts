import { PrismaClient } from '@prisma/client';
import { FieldType, FormType } from '../src/database/kysely/enums';

const prisma = new PrismaClient();

async function createOutpatientMedicalRecordFormsV2() {
	const forms = [
		{
			"platformId": 1,
			"index": 1,
			"name": "Thông tin khách hàng",
			"type": FormType.OUTPATIENT_MEDICAL_RECORD_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Họ và tên",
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
					"label": "Ngày sinh",
					"type": FieldType.DATE,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Tuổi",
					"type": FieldType.NUMBER,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Giới tính",
					"type": FieldType.SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Nam",
							"Nữ"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Điện thoại",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Nghề nghiệp",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Dân tộc",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Mã dân tộc",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "Quốc tịch",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "Mã quốc tịch",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 7,
					"label": "Địa chỉ",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 8,
					"label": "Đối tượng",
					"type": FieldType.SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"BHYT",
							"Thu phí",
							"Miễn",
							"Khác"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 9,
					"label": "Số thẻ BHYT",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 9,
					"label": "Số Căn cước/Hộ chiếu/Số định danh cá nhân",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 10,
					"label": "Họ và tên thân nhân của NB khi cần báo tin",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 10,
					"label": "Điện thoại thân nhân",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				}
			]
		},
		{
			"platformId": 1,
			"index": 2,
			"name": "Lý do vào viện",
			"type": FormType.OUTPATIENT_MEDICAL_RECORD_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Lý do vào viện, vấn đề sức khỏe",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				}
			]
		},
		{
			"platformId": 1,
			"index": 3,
			"name": "Hỏi bệnh",
			"type": FormType.OUTPATIENT_MEDICAL_RECORD_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Quá trình bệnh lý và diễn biến lâm sàng",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 1,
					"label": "Tiền sử bệnh dị ứng",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Tiền sử bệnh của bản thân",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Tiền sử bệnh của gia đình",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
			]
		},
		{
			"platformId": 1,
			"index": 4,
			"name": "Khám bệnh",
			"type": FormType.OUTPATIENT_MEDICAL_RECORD_V2,
			"metadata": {
			},
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Toàn thân",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Mạch",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Nhiệt độ",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Huyết áp",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Nhịp thở",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Cân nặng",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Chiều cao",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Tuần hoàn",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Hô hấp",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "Tiêu hóa",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "Thận - tiết niệu",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 7,
					"label": "Thần kinh",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 7,
					"label": "Cơ – xương – khớp",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 8,
					"label": "Tai – mũi – họng",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 8,
					"label": "Răng – hàm – mặt",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 9,
					"label": "Mắt",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 9,
					"label": "Bệnh lý khác",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 10,
					"label": "Tóm tắt các xét nghiệm, cận lâm sàng",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 11,
					"label": "Chẩn đoán lúc vào viện (tên)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 11,
					"label": "Chẩn đoán lúc vào viện (mã)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 12,
					"label": "Đã xử lý",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
						"linkOrder": true,
					},
				},
				{
					"platformId": 1,
					"index": 13,
					"label": "Chẩn đoán khi ra viện (tên)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 13,
					"label": "Chẩn đoán khi ra viện (mã)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 14,
					"label": "Điều trị ngoại trú từ ngày",
					"type": FieldType.DATE,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 14,
					"label": "Điều trị ngoại trú tới ngày",
					"type": FieldType.DATE,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 15,
					"label": "Bác sỹ khám bệnh",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
			]
		},
		{
			"platformId": 1,
			"index": 5,
			"name": "Tổng kết bệnh án",
			"type": FormType.OUTPATIENT_MEDICAL_RECORD_V2,
			"metadata": {
			},
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Tóm tắt quá trình bệnh lý và diễn biến lâm sàng",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Tóm tắt kết quả xét nghiệm cận lâm sàng có giá trị chẩn đoán",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Chẩn đoán bệnh chính (tên)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Chẩn đoán bệnh chính (mã ICD)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Chẩn đoán bệnh kèm theo nếu có (tên)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Chẩn đoán bệnh kèm theo nếu có (mã ICD)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Biến chứng nếu có (tên)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Biến chứng nếu có (mã ICD)",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "Phương pháp điều trị",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 7,
					"label": "Tình trạng ra viện",
					"type": FieldType.SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Khỏi", "Đỡ", "Không thay đổi", "Nặng hơn", "Tử vong", "Tiên lượng nặng xin về", "Chưa xác định"
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 8,
					"label": "Hướng điều trị và các chế độ tiếp theo",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
			]
		},
		{
			"platformId": 1,
			"index": 5,
			"name": "Phiếu theo dõi điều trị",
			"type": FormType.OUTPATIENT_MEDICAL_RECORD_V2,
			"metadata": {
			},
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Tờ số",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Số vào viện",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Mã người bệnh",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Khoa",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Phòng",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Giường",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Chẩn đoán",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Chẩn đoán phân biệt",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Thời gian",
					"type": FieldType.DATE,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Diễn biến bệnh",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "Chỉ định",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
				{
					"platformId": 1,
					"index": 6,
					"label": "Bác sỹ chỉ định",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},
			]
		},
	]

	const formQuery = await prisma.formServiceForm.findMany({
		where: {
			platformId: 1,
			type: FormType.OUTPATIENT_MEDICAL_RECORD_V2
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
				type: FormType.OUTPATIENT_MEDICAL_RECORD_V2,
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
	await createOutpatientMedicalRecordFormsV2();
}

main()
	.catch((e) => {
		throw e;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});