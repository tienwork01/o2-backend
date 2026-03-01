import { CategoryType, PrismaClient } from '@prisma/client';
import { FieldType, FormType } from '../src/database/kysely/enums';
import { getCategories } from './helpers';

const prisma = new PrismaClient();

async function createInformationCollectionForms() {
	const acneCausingFactorsField = await prisma.formServiceField.findFirst({
		where: {
			label: 'Các yếu tố gây mụn',
			form: {
				type: FormType.CHECKUP_RESULT_V2,
			},
			isActive: true,
		},
	})

	const informationCollectionForms = [
		{
			"platformId": 1,
			"index": 1,
			"name": "Chỉ số sinh hiệu",
			"type": FormType.INFORMATION_COLLECTION_V2,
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
			"name": "Mong muốn điều trị",
			"type": FormType.INFORMATION_COLLECTION_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Vấn đề muốn điều trị",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							"Mụn trứng cá mặt",
							"Mụn trứng cá cơ thể (lưng, ngực, vai...)",
							"Thâm mụn",
							"Sẹo rỗ do mụn",
							"Khác"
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
							"Mụn trứng cá",
							"Kiểm soát nhờn",
							"Phục hồi da yếu, nhạy cảm",
							"Thâm mụn",
							"Sẹo rỗ, sẹo mụn",
							"Lỗ chân lông to",
							"Chăm sóc trắng sáng, trẻ hoá làn da"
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
							"Mụn trứng cá",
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
			"name": "Thời điểm khởi phát mụn",
			"type": FormType.INFORMATION_COLLECTION_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Thời gian bị mụn/sẹo",
					"type": FieldType.SELECT,
					"metadata": {
						"placeholder": "Chọn thời gian bị mụn/sẹo",
						"options": [
							"Dưới 6 tháng",
							"Từ 6 tháng đến 1 năm",
							"Từ 1 năm đến 3 năm",
							"Hơn 3 năm"
						],
						"required": false,
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Có thời điểm nổi mụn bất thường hoặc bùng phát mụn",
					"type": FieldType.TEXT,
					"metadata": {
						"placeholder": "Nhập",
						"required": false,
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 4,
			"name": "Lịch sử điều trị",
			"type": FormType.INFORMATION_COLLECTION_V2,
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
										"Bác sĩ da liễu (Bệnh viện/phòng khám)",
										"Spa/TMV (không có bác sĩ)",
										"Tự điều trị tại nhà"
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
			"type": FormType.INFORMATION_COLLECTION_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Loại yếu tố",
					"type": FieldType.GROUP_SECTION,
					"metadata": {
						"groups": [
							{
								"index": 1,
								"label": "Loại yếu tố",
								"type": FieldType.SELECT,
								"metadata": {
									"placeholder": "Chọn loại yếu tố",
									"options": [
										"Yếu tố nội tiết và bệnh lý",
										"Thói quen sinh hoạt và ăn uống",
										"Môi trường và nghề nghiệp",
										"Thói quen CSD và vệ sinh"
									],
									"required": false,
								},
							},
							{
								"index": 2,
								"label": "Yếu tố",
								"type": FieldType.SELECT,
								"metadata": {
									"placeholder": "Chọn yếu tố",
									"sections": [
										{
											"group": "Yếu tố nội tiết và bệnh lý",
											"options": [
												"Chu kỳ kinh nguyệt",
												"Bùng phát mụn khi đến chu kỳ kinh",
												"Kế hoạch mang thai",
												"Có sử dụng thuốc tránh thai",
												"Căng thẳng, stress",
												"Thuốc sử dụng trong 6 tháng gần đây",
												"TPCN sử dụng trong 6 tháng gần đây",
												"Tiền sử mụn trong gia đình (ba mẹ, anh chị em ruột)",
												"Tiền sử dị ứng/kích ứng",
												"Bệnh lý kèm theo"
											]
										},
										{
											"group": "Thói quen sinh hoạt và ăn uống",
											"options": [
												"Ăn các món nhiều dầu mỡ, béo bão hòa",
												"Sử dụng sữa động vật và các chế phẩm từ sữa",
												"Sử dụng các loại thực phẩm có chỉ số đường huyết (GI) cao",
												"Lượng nước uống trung bình mỗi ngày",
												"Thời điểm đi ngủ",
												"Chất lượng giấc ngủ",
												"Hút thuốc lá"
											]
										},
										{
											"group": "Môi trường và nghề nghiệp",
											"options": [
												"Môi trường sống",
												"Nghề nghiệp"
											]
										},
										{
											"group": "Thói quen CSD và vệ sinh",
											"options": [
												"Trang điểm",
												"Tẩy trang/làm sạch da",
												"Thói quen sờ, cạy, nặn mụn",
												"Da sau khi tự nặn/cạy mụn tại nhà",
												"Vệ sinh vật dụng cá nhân"
											]
										}
									]
								},
							},
							{
								"platformId": 1,
								"index": 3,
								"label": "Tình trạng",
								"type": FieldType.MULTI_SELECT,
								"metadata": {
									"placeholder": "Chọn",
									"required": false,
									"groupedOptions": [
										[
											"Ít hơn 21 ngày",
											"Từ 21-35 ngày",
											"Hơn 35 ngày",
											"Tuỳ tháng, không ổn định (lúc ngắn, lúc dài)"
										],
										[
											"Không có sự thay đổi (hoặc chỉ nổi rải rác vài nốt viêm)",
											"Đồng loạt nổi nhiều mụn viêm, trước khi hành kinh 1 tuần hoặc tuần hành kinh",
											"Cả trước và trong kỳ đều nổi nhiều mụn viêm",
											"Không chắc / Không để ý"
										],
										[
											"Đang mang thai",
											"Đang mong muốn có thai (không tránh thai)",
											"Có dự định mang thai trong 6-12 tháng tới",
											"Không có kế hoạch mang thai trong vòng 1 năm tới"
										],
										[
											"Không sử dụng",
											"Có sử dụng và đang dùng đến hiện tại",
											"Có sử dụng, nhưng đã ngưng dưới 6 tháng",
											"Có sử dụng, nhưng đã ngưng hơn 6 tháng"
										],
										[
											"Rất thường xuyên - hầu như ngày nào cũng có cảm giác căng thẳng",
											"Thỉnh thoảng - tùy thời điểm, có lúc bị stress nhẹ",
											"Hiếm khi - ít khi cảm thấy căng thẳng",
											"Hầu như không bị stress"
										],
										[
											"Thuốc có chứa Corticoid (thường dùng để chống viêm, dị ứng, hen suyễn, đau khớp…)",
											"Steroid tăng cơ (thường dùng khi tập gym để tăng cơ nhanh)",
											"Thuốc điều trị lao (Isoniazid, Rifampicin)",
											"Vitamin B6 hoặc B12 liều cao",
											"Thuốc điều trị động kinh (Phenytoin, Carbamazepine)",
											"Thuốc chống trầm cảm(Lithium)",
											"Thuốc ức chế miễn dịch (cyclosporine, azathioprine)",
											"Thuốc khác",
											"Không sử dụng bất kỳ loại thuốc nào kể trên"
										],
										[
											"Đang sử dụng",
											"Đã ngưng",
											"Không sử dụng"
										],
										[
											"Có - mụn nặng và có để lại sẹo rỗ",
											"Có - từng bị mụn nhưng không bị sẹo rỗ",
											"Không - không ai bị mụn hay sẹo rỗ",
											"Không chắc / Không để ý"
										],
										[
											"Có",
											"Không"
										],
										[
											"Có",
											"Không"
										],
										[
											"Rất thường xuyên - gần như mỗi ngày",
											"Thường xuyên - khoảng 3-5 lần/tuần",
											"Thỉnh thoảng - khoảng 1-2 lần/tuần",
											"Hiếm khi hoặc hầu như không sử dụng"
										],
										[
											"Rất thường xuyên - gần như mỗi ngày",
											"Thường xuyên - khoảng 3-5 lần/tuần",
											"Thỉnh thoảng - khoảng 1-2 lần/tuần",
											"Hiếm khi hoặc hầu như không sử dụng"
										],
										[
											"Rất thường xuyên - gần như mỗi ngày",
											"Thường xuyên - khoảng 3-5 lần/tuần",
											"Thỉnh thoảng - khoảng 1-2 lần/tuần",
											"Hiếm khi hoặc hầu như không sử dụng"
										],
										[
											"Dưới 1 lít/ngày",
											"1 - dưới 1,5 lít/ngày",
											"1,5 - dưới 2 lít/ngày",
											"Từ 2 lít trở lên/ngày"
										],
										[
											"Ngủ rất khuya (Sau 12 giờ đêm)",
											"Ngủ lúc khuya (Từ 11 giờ đêm đến 12 giờ đêm)",
											"Ngủ sớm (Trước 11 giờ đêm)",
											"Giờ giấc ngủ không cố định, rất thất thường"
										],
										[
											"Ngủ đủ 7-8 tiếng mỗi đêm",
											"Ngủ ít hơn 6 tiếng mỗi đêm",
											"Dễ vào giấc, ngủ liền mạch",
											"Khó vào giấc, trằn trọc trước khi ngủ",
											"Hay tỉnh dậy giữa đêm, ngủ không sâu giấc",
											"Thức dậy thấy tỉnh táo, sảng khoái",
											"Thức dậy cảm thấy mệt mỏi, uể oải"
										],
										[
											"Có hút thuốc lá thường xuyên (hàng ngày)",
											"Có hút thuốc lá thỉnh thoảng (vài lần/tuần hoặc vài lần/tháng)",
											"Không hút thuốc lá, nhưng thường xuyên hít phải khói thuốc (hút thuốc thụ động)",
											"Không hút thuốc lá và ít khi tiếp xúc với khói thuốc"
										],
										[
											"Thường xuyên có nhiều bụi bẩn, khí thải (công nghiệp, giao thông), hoặc khói thuốc lá",
											"Môi trường nóng bức và có độ ẩm cao",
											"Thường xuyên tiếp xúc với ánh nắng mặt trời có cường độ UV cao",
											"Nguồn nước sinh hoạt có nhiều cặn hoặc nghi ngờ ô nhiễm",
											"Môi trường sạch sẽ, thoáng mát, ít tiếp xúc với các yếu tố trên"
										],
										[
											"Thường xuyên ở môi trường nóng ẩm, đổ nhiều mồ hôi (ví dụ: vận động viên, huấn luận viên, vũ công, lính cứu hoả, đầu bếp,...)",
											"Thường xuyên tiếp xúc với hóa chất, dầu mỡ, bụi bẩn công nghiệp (ví dụ: đầu bếp, thợ cơ khí, công nhân nhà máy lọc dầu/làm đường nhựa,...)",
											"Phải đeo khẩu trang liên tục hoặc có các vật dụng gây ma sát/áp lực lên da (ví dụ: nhân viên y tế, tiếp viên,phục vụ nhà hàng/khách sạn, nhân viên phòng LAB, người đội nón bảo hiểm...)",
											"Lịch trình làm việc thất thường, đặc biệt là phải làm ca đêm (ví dụ: tiếp viên hàng không, bảo vệ, nhân viên khách sạn/nhà hàng/bar/club...)",
											"Thường xuyên tiếp xúc trực tiếp với ánh nắng mặt trời (ví dụ: Nông dân, công nhân, nhân viên giao hàng, công an giao thông, hướng dẫn viên du lịch,...)",
											"Nghề nghiệp khác"
										],
										[
											"Hầu như mỗi ngày (5-7 ngày/tuần)",
											"Vài lần một tuần (2-4 ngày/tuần)",
											"Thỉnh thoảng, khi có dịp đặc biệt (1-2 lần/tháng)",
											"Rất hiếm khi hoặc không bao giờ trang điểm",
										],
										[
											"Dầu/Sáp tẩy trang",
											"Nước tẩy trang",
											"Sữa rửa mặt (SRM)",
											"Không sử dụng tẩy trang",
											"Khác"
										],
										[
											"Rất thường xuyên (Hầu như mỗi ngày / Hơn 4 lần/tuần)",
											"Thường xuyên (Vài lần một tuần / Khoảng 2-4 lần/tuần)",
											"Thỉnh thoảng (Vài lần một tháng / Khoảng 1-2 lần/tháng)",
											"Rất hiếm khi hoặc không bao giờ tự cạy, nặn mụn"
										],
										[
											"Sưng đỏ, đau rát hơn, có mủ hoặc dịch",
											"Để lại vết thâm sạm, khó mờ hoặc hình thành sẹo (rỗ/lõm/lồi)",
											"Mụn mới mọc lên nhiều hơn hoặc lây lan sang các vùng da xung quanh",
											"Vết mụn nhanh lành, không để lại thâm sẹo hay dấu hiệu bất thường nào"
										],
										[
											"Rất thường xuyên (Mỗi ngày hoặc 2-3 ngày/lần)",
											"Thường xuyên (Mỗi tuần hoặc 2 tuần/lần)",
											"Thỉnh thoảng (Mỗi tháng hoặc vài tháng/lần)",
											"Rất hiếm khi hoặc không bao giờ vệ sinh"
										]
									],
									"hiddenDisplay": [
										{
											"dependentFactor": "Trang điểm",
											"selectedValues": [
												"Rất hiếm khi hoặc không bao giờ trang điểm"
											]
										},
										{
											"dependentFactor": "Tẩy trang/làm sạch da",
											"selectedValues": [
												"Sạch sâu, thông thoáng và không có cảm giác nhờn dính hay bí bách"
											]
										},
										{
											"dependentFactor": "Thói quen sờ, cạy, nặn mụn",
											"selectedValues": [
												"Rất hiếm khi hoặc không bao giờ tự cạy, nặn mụn"
											]
										},
										{
											"dependentFactor": "Vệ sinh vật dụng cá nhân",
											"selectedValues": [
												"Rất thường xuyên (Mỗi ngày hoặc 2-3 ngày/lần)"
											]
										},
										{
											"dependentFactor": "Bùng phát mụn khi đến chu kỳ kinh",
											"selectedValues": [
												"Không có sự thay đổi (hoặc chỉ nổi rải rác vài nốt viêm)"
											]
										},
										{
											"dependentFactor": "Có sử dụng thuốc tránh thai",
											"selectedValues": [
												"Không sử dụng"
											]
										},
										{
											"dependentFactor": "Căng thẳng, stress",
											"selectedValues": [
												"Hầu như không bị stress"
											]
										},
										{
											"dependentFactor": "Thuốc sử dụng trong 6 tháng gần đây",
											"selectedValues": [
												"Không sử dụng bất kỳ loại thuốc nào kể trên"
											]
										},
										{
											"dependentFactor": "TPCN sử dụng trong 6 tháng gần đây",
											"selectedValues": [
												"Không sử dụng"
											]
										},
										{
											"dependentFactor": "Tiền sử mụn trong gia đình (ba mẹ, anh chị em ruột)",
											"selectedValues": [
												"Không - không ai bị mụn hay sẹo rỗ"
											]
										},
										{
											"dependentFactor": "Tiền sử dị ứng/kích ứng",
											"selectedValues": [
												"Không"
											]
										},
										{
											"dependentFactor": "Ăn các món nhiều dầu mỡ, béo bão hòa",
											"selectedValues": [
												"Hiếm khi hoặc hầu như không sử dụng"
											]
										},
										{
											"dependentFactor": "Sử dụng sữa động vật và các chế phẩm từ sữa",
											"selectedValues": [
												"Hiếm khi hoặc hầu như không sử dụng"
											]
										},
										{
											"dependentFactor": "Sử dụng các loại thực phẩm có chỉ số đường huyết (GI) cao",
											"selectedValues": [
												"Hiếm khi hoặc hầu như không sử dụng"
											]
										},
										{
											"dependentFactor": "Lượng nước uống trung bình mỗi ngày",
											"selectedValues": [
												"Từ 2 lít trở lên/ngày"
											]
										},
										{
											"dependentFactor": "Thời điểm đi ngủ",
											"selectedValues": [
												"Ngủ sớm (Trước 11 giờ đêm)"
											]
										},
										{
											"dependentFactor": "Chất lượng giấc ngủ",
											"selectedValues": [
												"Ngủ đủ 7-8 tiếng mỗi đêm",
												"Dễ vào giấc, ngủ liền mạch",
												"Thức dậy thấy tỉnh táo, sảng khoái"
											]
										},
										{
											"dependentFactor": "Hút thuốc lá",
											"selectedValues": [
												"Không hút thuốc lá và ít khi tiếp xúc với khói thuốc"
											]
										},
										{
											"dependentFactor": "Môi trường sống",
											"selectedValues": [
												"Môi trường sạch sẽ, thoáng mát, ít tiếp xúc với các yếu tố trên"
											]
										},
										{
											"dependentFactor": "Bệnh lý kèm theo",
											"selectedValues": [
												"Không"
											]
										},
									]
								},
								"isActive": true
							},
						],
						"linkFieldId": acneCausingFactorsField?.id,
						// "linkFormId": acneCausingFactorsField?.formId,
						"isActive": true
					},
				}
			]
		},
		{
			"platformId": 1,
			"index": 6,
			"name": "Thói quen chăm sóc da tại nhà",
			"type": FormType.INFORMATION_COLLECTION_V2,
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
			"index": 7,
			"name": "Kỳ vọng của khách hàng",
			"type": FormType.INFORMATION_COLLECTION_V2,
			"isActive": true,
			"fields": [
				{
					"platformId": 1,
					"index": 1,
					"label": "Vấn đề khó chịu",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Điều trị nhiều lần nhưng chưa thấy hiệu quả',
							'Bị tái phát nhiều lần sau khi điều trị thành công',
							'Khác'
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Hướng điều trị mong muốn",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Ưu tiên sử dụng sản phẩm bôi thoa mỗi sáng - tối tại nhà (bận rộn, muốn  hạn chế đi lại tái khám)',
							'Ưu tiên sử dụng các dịch vụ tại phòng khám hơn (vì ngại bôi thoa nhiều)',
							'Ưu tiên sử dụng thuốc uống theo chỉ định của bác sĩ',
							'Kết hợp nhiều phương pháp trên (tuỳ tình trạng) để đạt hiệu quả cao nhất',
							'Không rõ, tuỳ theo chỉ định của bác sĩ',
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 3,
					"label": "Giải pháp điều trị mong muốn",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Điều trị với các phương pháp cơ bản, tiết kiệm (hiệu quả có thể đến chậm hơn)',
							'Điều trị với các phương pháp hiệu quả nhanh/công nghệ cao',
							'Cân đối giữa hiệu quả và chi phí vừa phải'
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 4,
					"label": "Rào cản khi điều trị",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Hay quên uống thuốc, thoa thuốc',
							'Ngại uống thuốc',
							'Khó có thể thay đổi thói quen ăn uống, sinh hoạt chưa lành mạnh',
							'Không thể thay đổi môi trường sống/làm việc bất lợi, có hại cho da',
							'Không tránh nắng được',
							'Chi phí còn hạn chế',
							'Khác'
						]
					},
					"isActive": true
				},
				{
					"platformId": 1,
					"index": 5,
					"label": "Sự kiện quan trọng sắp tới",
					"type": FieldType.MULTI_SELECT,
					"metadata": {
						"placeholder": "Chọn",
						"required": false,
						"options": [
							'Có',
							'Không'
						]
					},
					"isActive": true
				},
			]
		},
		{
			"platformId": 1,
			"index": 8,
			"name": "Kênh mua hàng mà khách hàng cảm thấy nhanh chóng và thuận tiện nhất",
			"type": FormType.INFORMATION_COLLECTION_V2,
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
			type: FormType.INFORMATION_COLLECTION_V2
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
				type: FormType.INFORMATION_COLLECTION_V2,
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