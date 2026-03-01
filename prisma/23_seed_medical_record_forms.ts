import { CategoryType, PrismaClient } from '@prisma/client';
import { FieldType, FormType } from '../src/database/kysely/enums';
import { faker } from '@faker-js/faker';
import { getCategories } from './helpers';

const prisma = new PrismaClient();

async function createMedicalRecordForms() {
	const medicalRecordForms = [
		{
			"platformId": 1,
			"index": 1,
			"name": "Thông tin dành cho bác sĩ",
			"type": FormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Chẩn đoán",
					"type": FieldType.TEMPLATE_TEXT,
					"metadata": {
						"required": true,
						"options": [
							"Mụn trứng cá",
							"Mụn trứng cá trung bình",
							"Mụn trứng cá nặng",
							"Thâm mụn",
							"Hồng ban do mụn",
							"Sẹo rỗ",
							"Da nhạy cảm",
							"Kích ứng da",
							"Viêm da tiết bã",
							"Tai biến da do corticosteroide",
							"Phát ban mụn trứng cá.",
							"Dày sừng nang lông",
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 1,
					"label": "Triệu chứng chính",
					"type": FieldType.TEMPLATE_TEXT,
					"metadata": {
						"required": true,
						"options": [
							'Mụn viêm',
							'Mụn mủ',
							'Mụn ẩn',
							'Mụn đầu trắng',
							'Mụn đầu đen',
							'Thâm mụn',
							'Hồng ban',
							'Sẹo rỗ',
							'Lỗ chân lông to',
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Tiến triển",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"options": [
							'Không đánh giá',
							'Có đáp ứng',
							'Đáp ứng rất tốt',
							'Đáp ứng chậm',
							'Không đáp ứng',
							'Cần chú ý theo dõi',
							'Tác dụng phụ',
							'Đổi thuốc',
							'Tăng cường phối hợp',
							'Tăng liều',
							'Giảm liều',
						],
						"mutuallyExclusiveOptions": [
							[
								'Có đáp ứng',
								'Đáp ứng rất tốt',
								'Đáp ứng chậm',
								'Không đáp ứng',
							]
						],
						"requireOneFromGroups": [
							[
								'Không đánh giá',
								'Có đáp ứng',
								'Đáp ứng rất tốt',
								'Đáp ứng chậm',
								'Không đáp ứng',
							]
						],
						"required": true,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Giai đoạn",
					"type": FieldType.SELECT,
					"metadata": {
						"options": [
							'Tư vấn da/SP/DV',
							'Tấn công',
							'Gần điều trị thành công',
							'Duy trì sau khi ĐTTC',
						],
						"required": true,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Thông tin khác",
					"type": FieldType.TEXT,
					"metadata": {
						"required": false,
						"options": [

						]
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 2,
			"name": "Thông tin tái khám",
			"type": FormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Số lần tái khám tối thiểu",
					"type": FieldType.NUMBER,
					"metadata": {
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 1,
					"label": "Hẹn ngày tái khám",
					"type": FieldType.DATE,
					"metadata": {
						"required": true,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Nội dung tái khám",
					"type": FieldType.TEXT,
					"metadata": {
						"required": false
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Lời dặn bác sĩ tới khách hàng",
					"type": FieldType.TEMPLATE_TEXT,
					"metadata": {
						"multiline": true,
						"options":
							[
								"- Không được hiến máu và có thai trong thời gian uống thuốc và sau khi ngừng thuốc 1 tháng \n- Không đồng thời dùng vitamin A trong thời gian này, tư vấn bác sĩ khi có ý định xâm lấn trên da hoặc triệt lông vì mục đích thẩm mỹ.",
								"- Không hiến máu trong thời gian uống thuốc và sau ngừng thuốc 1 tháng. Hạn chế thức ăn giàu vitamin A (thịt bò, cà rốt, cà chua, bí ngô). \n- Hạn chế rượu bia. \n- Tránh nắng",
								"- Khách hàng nên: Ăn nghỉ điều độ, tránh thức khuya, giảm căng thẳng lo lắng, tránh nắng và hạn chế sử dụng các thiết bị điện có ánh sáng xanh (điện thoại, máy tính...), sử dụng thuốc và sản phẩm theo chỉ dẫn của Bác sĩ. \n- Tái khám đúng hẹn.",
								"- Không sờ tay lên mặt (Trừ lúc thoa thuốc), không tự cạy, nặn mụn.",
								"- Hạn chế thức ăn: Nhiều dầu, mỡ, bơ, ngọt, gia vị (Hạt tiêu, ớt, tỏi, gừng,vv...) \n- Không uống rượu bia trong thời gian dùng thuốc, uống nhiều nước (2 - 3 lít/24h) \n- Ăn nhiều rau, củ, quả",
								"- Bác sĩ đã tư vấn, khách hàng đồng ý peel và chấp nhận tác dụng phụ của peel.",
								"** Sau peel: \n* Trong 3 ngày đầu da có thể có: vẩy, hơi đỏ, hơi rát: Cấp ẩm (xịt khoáng). \n- Rửa mặt nhẹ nhàng bằng nước muối sinh lý. \n- Tránh nắng và ánh sáng xanh. \n- Thuốc và các sản phẩm (nếu có) dùng theo chỉ dẫn của bác sỹ. \n* Từ ngày thứ 4 - 7 nếu da không có vẩy, không đỏ thì có thể dùng sữa rửa mặt dịu nhẹ, không hạt. \n- Chỉ dùng sữa rửa mặt hoặc kem chống nắng khi da bong hết vẩy, hết đỏ, nếu có vảy để bong tự nhiên, không cạy vảy, không uống rượu bia và các đồ cay nóng. \n- Sau thời gian này việc chống nắng và cấp đủ ẩm cho da là cần thiết để duy trì được sự trắng sáng cho da.",
								"** Sau Laser: Da vùng điều trị \n- Trong 3 ngày đầu da hơi căng, đỏ, hơi rát, có vẩy: Cấp ẩm (xịt khoáng), rửa mặt nhẹ nhàng bằng nước muối sinh lý, tránh nắng và ánh sáng xanh, thuốc và các sản phẩm (nếu có) dùng theo chỉ dẫn của bác sỹ, uống viên chống nắng, bôi serum phục hồi. \n- Từ ngày thứ 4 - 7 vảy da bắt đầu bong cần chăm sóc kỹ càng. Chỉ dùng sữa rửa mặt hoặc kem chống nắng khi da bong hết vẩy, hết đỏ, nếu có vảy để bong tự nhiên, không cạy vảy, không uống rượu bia và các đồ cay nóng. \n- Sau thời gian này việc chống nắng và cấp đủ ẩm cho da bạn là cần thiết để duy trì được sự trắng sáng.",
								"** Sau Lăn kim: Có thể có: vẩy, da hơi đỏ, hơi rát \n- Trong 3 ngày đầu: Cấp ẩm (xịt khoáng), rửa mặt nhẹ nhàng bằng nước muối sinh lý, tránh nắng và ánh sáng xanh. Thuốc và các sản phẩm (nếu có) dùng theo chỉ dẫn của bác sỹ. \n- Từ ngày thứ 4 - 7 nếu không vẩy, không đỏ thì có thể dùng sữa rửa mặt dịu nhẹ, không hạt, uống viên chống nắng, có thể bôi serum phục hồi, cấp ẩm. Chỉ dùng sữa rửa mặt hoặc kem chống nắng khi da bong hết vẩy, hết đỏ, nếu có vảy để bong tự nhiên, không cạy vảy, không uống rượu bia và các đồ cay nóng. \n- Sau thời gian này việc chống nắng và cấp đủ ẩm cho da bạn là cần thiết để duy trì được sự trắng sáng.",
								"- HẠN CHẾ: THỨC KHUYA / BÉO - NGỌT - CHIÊN - XÀO- NƯỚNG - CAY - RƯỢU- BIA - CAFE (TĂNG CƯỜNG RAU XANH - TRÁI CÂY VÀ UỐNG ĐỦ NƯỚC #2 LÍT/ NGÀY)",
								"- Sau lấy nhân mụn về nhà hạn chế sử dụng các loại sản phẩm chăm sóc da vào tối ngày đầu tiên, chỉ nên rửa mặt bằng nước muối sinh lý hoặc sữa rửa mặt dịu nhẹ.",
								"- Sau điện di dưỡng chất khoảng 1 giờ có thể rửa mặt và chăm sóc da như thường ngày.",
								"- Hạn chế đồ ăn ngọt, dầu mỡ, hạn chế đường, sữa, tránh thức khuya, giảm căng thẳng lo lắng. Ăn nhiều rau xanh. Uống 2-3 lít nước/ngày. \n- Tránh nắng.",
								"- Hạn chế sử dụng các loại đồ uống có cồn.",
								"- Hạn chế đồ ngọt, thịt động vật, sữa và chế phẩm từ sữa động vật.",
								"- Không được hiến máu hoặc có thai trong thời gian uống thuốc và sau khi ngừng thuốc ít nhất 01 tháng. \n- Không đồng thời dùng vitamin A trong thời gian này, tư vấn bác sỹ trước khi dùng thêm thuốc mới khác.",
								"- TÁI KHÁM ĐỊNH KỲ MỖI THÁNG SAU KHI NGƯNG THUỐC (ÍT NHẤT 3 LẦN) \n- CHÚ Ý CHẾ ĐỘ ĂN UỐNG- NGỦ NGHỈ - SINH HOẠT VÀ CÁC SẢN PHẨM CHĂM SÓC DA NHẰM HẠN CHẾ MỤN TÁI PHÁT",
								"** Sau peel: \n* Trong 3 ngày đầu da có thể có: vẩy, hơi đỏ, hơi rát: Cấp ẩm (xịt khoáng); \n- Rửa mặt nhẹ nhàng bằng nước muối sinh lý HOẶC NƯỚC LẠNH NHIỀU LẦN / NGÀY \n- Tránh nắng và ánh sáng xanh \n- Thuốc và các sản phẩm (nếu có) dùng theo chỉ dẫn của bác sỹ \n* Từ ngày thứ 4 - 7 nếu da không có vẩy, không đỏ thì có thể dùng sữa rửa mặt dịu nhẹ, không hạt \n- Chỉ dùng sữa rửa mặt hoặc kem chống nắng khi da bong hết vẩy, hết đỏ, nếu có vảy để bong tự nhiên, không cạy vảy, không uống rượu bia và các đồ cay nóng \n- Sau thời gian này việc chống nắng và cấp đủ ẩm cho da là cần thiết để duy trì được sự trắng sáng cho da.",
								"- LIÊN HỆ VỚI PHÒNG KHÁM TRƯỚC KHI HẾT THUỐC 3-5 NGÀY GIÚP ĐIỀU TRỊ KHÔNG GIÁN ĐOẠN (NẾU KHÁM ONLINE)",
								"** Sau peel lưng: \n- Trong 3 ngày đầu da có thể có: vẩy, hơi đỏ, hơi rát: Cấp ẩm (xịt khoáng); tắm nhẹ nhàng bằng nước muối sinh lý hoặc nước lạnh; Tránh nắng kỹ. \n- Từ ngày thứ 4 - 7 nếu da không có vẩy, không đỏ thì có thể dùng sữa tắm dịu nhẹ, không hạt; Thời gian này việc chống nắng và cấp đủ ẩm cho da là cần thiết để duy trì được sự trắng sáng cho da. \n- Chỉ dùng sữa tắm điều trị mụn sau khi bong da vẩy hết (khoảng 7 ngày sau peel)",
								"Làm xét nghiệm SGOT, SGPT, TRIGLYCERID, CHOLESTEROL toàn phần, HDL- C., LDL- C trước lần tái khám sau",
								"Liên hệ lại với phòng khám trước khi hết thuốc 2-3 ngày, tránh gián đoạn điều trị (nếu khám online)",
								"- 3 ngày đầu: rửa mặt nước lạnh hoặc nước muối sinh lý- serum welmax sáng- tối \n- Ngày 4-7: Sáng: SRM- serum welmax, KCN , tối: tẩy trang- SRM- serum welmax",
								"Tránh thức khuya, hạn chế thức ăn béo, ngọt, sữa động vật, uống nhiều nước. Không tự ý nặn mụn. Uống thuốc theo đơn và tái khám đúng hẹn.",
								"Tiếp tục bôi thuốc và chăm sóc da như cũ",
								"XN (nhịn đói): AST, ALT, cholesterol toàn phần, triglyceride. Tái khám mang kết quả XN cho BS xem.",
								"- Ngày đầu: rửa mặt nước lạnh \n- Ngày 2-7: Sáng: SRM - serum Wellmax - KCN , Tối: Tẩy trang - SRM - serum Wellmax - chấm mụn viêm nếu có",
								"Tránh thức khuya, hạn chế stress. Chỉ trang điểm khi thật cần thiết. Không tự nặn mụn. Không đưa tay lên mặt (trừ lúc rửa mặt và thoa thuốc). Kiêng đồ ngọt, béo, sữa động vật. Tránh nắng. Uống thuốc và tái khám đúng hẹn.",
								"Que thử thai (cân nhắc). Xét nghiệm công thức máu, creatinine máu, tổng phân tích nước tiểu, AST, ALT, bilan mỡ máu.",
								"- Không uống đồ ngọt, không uống sữa bò và các chế phẩm từ sữa bò như trà sữa, cà phê sữa, phomai, bơ, kem... \n- Ăn nhiều rau xanh, trái cây. Ăn thịt, cá, trứng, cá béo (cá hồi, cá hú, cá chim), hải sản có vỏ (nghêu, sò, hàu, tôm, cua....) \n- Uống tối thiểu 2l nước/ngày. Uống thêm nước dừa, nước cam ép, nước cà rốt. Uống sữa đậu nành, sữa hạt (hạn chế sữa đóng gói công nghiệp). \n- Ngủ sớm trước 11h. \n- Không sờ tay lên mặt. Không tự ý cạy nặn mụn. Hạn chế nằm úp mặt vào gối. \n- Chăn, drap giặt 1 tuần/lần.",
								"Sau peel thoa ẩm sáng, tối sau 3 ngày dùng srm, ẩm, tt, kcn tránh nắng thoa mụn sau peel 1 tuần",
								"** Sau peel: \n- Trong 3 ngày đầu da có thể có: vẩy, hơi đỏ, hơi rát. Rửa mặt nhẹ nhàng bằng nước muối sinh lý hoặc SRM Floxia. Tránh nắng \n- Từ ngày thứ 4 - 7 nếu da không có vẩy, không đỏ thì có thể bôi kem chống nắng khi cần thiết. Nếu có vảy để bong tự nhiên, không cạy vảy. \n- Trong 7 ngày: Cấp ẩm 2-3 lần/ngày bằng xịt khoáng hoặc wellmax; \n- Có thể thoa thuốc sau 7-10 ngày. Duy trì thuốc uống (nếu có) trong suốt thời gian sau peel",
								"Bác sĩ đã tư vấn, khách hàng đồng ý IPL và chấp nhận tác dụng phụ của IPL",
								"** Sau peel: \n- Trong 3 ngày đầu da có thể có: vẩy, hơi đỏ, hơi rát. \n- Trong 7 ngày: Cấp ẩm 3 lần/ngày sáng - trưa - tối bằng xịt khoáng - serum fixderma; Rửa mặt nhẹ nhàng bằng srm uriage (rửa nhanh, nhẹ nhàng bằng các đầu ngón tay) sáng - tối. Tránh nắng. \n- Từ ngày thứ 4 - 7 nếu da không có vẩy, không đỏ thì có thể bôi kem chống nắng khi cần thiết. Nếu có vảy để bong tự nhiên, không cạy vảy. \n- Có thể thoa thuốc sau 7-10 ngày. Duy trì thuốc uống (nếu có) trong suốt thời gian sau peel",
								"Xét nghiệm công thức máu, creatinine máu, AST, ALT, bilan mỡ máu. Tái khám mang kết quả cho BS.",
								"Sau peel: Trong 3 ngày đầu, không dùng tẩy trang, sữa rửa mặt và kem chống nắng. Lau mặt bằng nước muối sinh lý, cấp ẩm bằng xịt khoáng/ serum. Dùng thuốc bôi mụn nếu có mụn. Tránh nắng kỹ bằng các liệu pháp che chắn",
								"** Sau peel: \n- Trong 3 ngày đầu da có thể có: vẩy, hơi đỏ, hơi rát: Cấp ẩm (xịt khoáng); Tắm nhẹ nhàng bằng nước sạch; Thuốc và các sản phẩm (nếu có) dùng theo chỉ dẫn của bác sỹ \n- Từ ngày thứ 4 - 7 nếu da không có vẩy, không đỏ thì có thể dùng sữa tắm dịu nhẹ, không hạt; nếu có vảy để bong tự nhiên, không cạy vảy, không uống rượu bia và các đồ cay nóng; tế bào chết sau khi bong ra hết mới dùng lại",
								"- 2 Ngày đầu: rửa mặt nước lạnh, serum Uriage sáng tối \n- Từ ngày 3-9: Sáng: SRM - serum Uriage - KCN , Tối: Tẩy trang - SRM - serum Uriage - chấm mụn viêm nếu có",
								"Kiêng thực phẩm giàu kali (vd: nước dừa, chuối,...)",
								"XN: CTM, creatinin, ure máu, Triglycerides, Cholesterol, HDL- Cholesterol, LDL- Cholesterol, AST, ALT, GGT",
								"** SAU PEEL: \n- 3 ngày đầu da có thể hơi đỏ, nhạy cảm, chỉ rửa mặt bằng nước muối sinh lí; xịt khoáng 2-3h/ lần; sp dưỡng 2-3 lần/ngày. \n- Từ ngày thứ 4 da có thể hơi sạm lại và bắt đầu bong tróc, lúc này dùng các sản phẩm chăm sóc da lại bình thường trừ những sản phẩm dễ gây kích ứng vd: Tẩy TBC, Retinol... bôi kem chống nắng đầy đủ và phải tránh nắng kĩ sau Peel. Mức độ bong tróc và thời gian bong tróc mỗi người là khác nhau và hiệu quả peel không tỉ lệ thuận với mức độ bong tróc.",
								"* 3 ngày đầu: \nSáng + tối: Rm nước muối - Xk đẫm mặt - thấm khô - wellmax \nTrưa: Xk đẫm mặt - thấm khô - wellmax \n* Từ ngày thứ 4: \nSáng + tối: Rm SRm (nhanh, nhẹ) - Xk đẫm mặt - thấm khô - wellmax \nTrưa: Xk đẫm mặt - thấm khô - wellmax"
							]
					},
					"isActive": true
				}
			]
		},
		{
			"platformId": 1,
			"index": 3,
			"name": "Dặn dò nội bộ",
			"type": FormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Dặn dò điều dưỡng",
					"type": FieldType.TEXT,
					"metadata": {
						"multiline": true,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Ghi chú điều phối",
					"type": FieldType.TEXT,
					"metadata": {
						"multiline": true,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Lưu ý khách hàng",
					"type": FieldType.SELECT,
					"metadata": {
						"tooltip": 'Nếu lưu ý là "Phàn nàn" thì lượt đến hiển thị màu đỏ',
						"options": [
							'Khách thường',
							'Có nhu cầu DV VIP',
							'Phàn nàn',
							'Ưu đãi',
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Ghi chú lưu ý",
					"type": FieldType.TEXT,
					"metadata": {
						"multiline": true,
					},
					"isActive": true
				}
			]
		},
	]

	const informationCollectionFormsQuery = await prisma.formServiceForm.findMany({
		where: {
			platformId: 1,
			type: FormType.MEDICAL_RECORD
		}
	});

	const checkDeletedForms = informationCollectionFormsQuery.filter((form) => !medicalRecordForms.find((f) => f.name === form.name));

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

	for (const form of medicalRecordForms) {
		const { fields, ...formInfo } = form;

		const existedForm = await prisma.formServiceForm.findFirst({
			where: {
				platformId: 1,
				type: FormType.MEDICAL_RECORD,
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

async function createMedicalRecordFormResponses() {
	const listForms = await prisma.formServiceForm.findMany({
		where: {
			type: FormType.MEDICAL_RECORD
		}
	});

	const listFormIds = listForms.map((form) => form.id);

	const listVisits = await prisma.clinicServiceVisit.findMany();

	const listVisitIds = listVisits.map((visit) => visit.id);


	listFormIds.forEach(async (formId) => {
		const field = await prisma.formServiceField.findMany({
			where: {
				formId: formId
			}
		});

		const listFieldIds = field.map((field) => field.id);

		listVisitIds.forEach(async (visitId) => {
			const isExisted = await prisma.formServiceFormResponse.findFirst({
				where: {
					formId: formId,
					referenceCode: visitId.toString()
				}
			});

			if (!isExisted) {
				const createdFormResponse = await prisma.formServiceFormResponse.create({
					data: {
						formId: formId,
						platformId: 1,
						referenceCode: visitId.toString(),
						userType: "CUSTOMER",
						createdById: 1,
						createdByName: "Admin",
					}
				});

				listFieldIds.forEach(async (fieldId) => {
					await prisma.formServiceFieldResponse.create({
						data: {
							platformId: 1,
							fieldId: fieldId,
							formResponseId: createdFormResponse.id,
							metadata: {
								value: faker.lorem.sentence()
							}
						}
					});
				}
				)

				console.log(`Created form response for form ${formId}`);
			}

		})
	})
}

async function main() {
	await createMedicalRecordForms();
	// await createMedicalRecordFormResponses();
}

main()
	.catch((e) => {
		throw e;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});