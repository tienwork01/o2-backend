import { PrismaClient } from '@prisma/client';
import { FieldType, FormType } from '../src/database/kysely/enums';

const prisma = new PrismaClient();

async function createOutpatientMedicalRecordForms() {
	const forms = [
		{
			"platformId": 1,
			"index": 1,
			"name": "Thông tin khách hàng",
			"type": FormType.OUTPATIENT_MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Họ và Tên",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 1,
					"label": "Số điện thoại",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 2,
			"name": "Lý do vào viện",
			"type": FormType.OUTPATIENT_MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Lý do vào viện",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Chọn",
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
			"type": FormType.OUTPATIENT_MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Quá trình bệnh lý",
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
			"type": FormType.OUTPATIENT_MEDICAL_RECORD,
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
					"index": 1,
					"label": "Các bộ phận",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 2,
					"label": "Tóm tắt lâm sàng",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 2,
					"label": "Chẩn đoán ban đầu",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 3,
					"label": "Đã xử lý",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
						"linkOrder": true,
					},
				},{
					"platformId": 1,
					"index": 3,
					"label": "Chẩn đoán khi ra viện",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 4,
					"label": "Điều trị ngoại trú từ ngày",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 4,
					"label": "Điều trị ngoại trú tới ngày",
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
			"type": FormType.OUTPATIENT_MEDICAL_RECORD,
			"metadata": {
			},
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
					"index": 2,
					"label": "Tóm tắt kết quả xét nghiệm cận lâm sàng có giá trị chẩn đoán",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 3,
					"label": "Chẩn đoán bệnh chính",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 3,
					"label": "Chẩn đoán bệnh kèm theo",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 4,
					"label": "Phương pháp điều trị",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 4,
					"label": "Tình trạng người bệnh ra viện",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
				},{
					"platformId": 1,
					"index": 5,
					"label": "Hướng điều trị và các chế độ tiếp theo",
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
			type: FormType.OUTPATIENT_MEDICAL_RECORD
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
				type: FormType.OUTPATIENT_MEDICAL_RECORD,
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
	await createOutpatientMedicalRecordForms();
}

main()
	.catch((e) => {
		throw e;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});