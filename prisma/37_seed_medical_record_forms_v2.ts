import { FormType, Prisma, PrismaClient } from '@prisma/client';
import { ClinicFieldType, ClinicFormType } from '../src/database/kysely/enums';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

class KeyManager {
	private keys: Record<string, string> = {};

	getKey(identifier: string): string {
		if (!this.keys[identifier]) {
			this.keys[identifier] = uuidv4();
		}
		return this.keys[identifier];
	}
}

const keyManager = new KeyManager();

async function createMedicalRecordFormsV2() {
	const getLinkFieldFormIds = async (labelFields: string[]) => {
		const fields = await prisma.formServiceField.findMany({
			where: {
				label: {
					in: labelFields
				},
				form: {
					type: 'INFORMATION_COLLECTION_V2',
					isActive: true,
				},
				isActive: true,
			}
		});
		return fields.map((field) => field.id);
	}

	const medicalRecordForms = [
		{
			"platformId": 1,
			"index": 1,
			"name": "NHU CẦU ĐIỀU TRỊ & LỊCH SỬ ĐIỀU TRỊ MỤN",
			"type": ClinicFormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"id": keyManager.getKey('form1_question1'),
					"platformId": 1,
					"index": 1,
					"label": "Bạn đang muốn cải thiện tình trạng nào?",
					"type": ClinicFieldType.CHOICE_MULTI,
					"metadata": {
						"required": true,
						"options": [
							{
								"key": uuidv4(),
								"label": "Mụn trứng cá mặt",
								"image": "https://upload.o2skin.asia/media/1755227232676-1755227229865"
							},
							{
								"key": uuidv4(),
								"label": "Mụn trứng cá cơ thể (lưng, ngực, vai...)",
								"image": "https://upload.o2skin.asia/media/1755227310288-1755227307832"
							},
							{
								"key": uuidv4(),
								"label": "Thâm mụn",
								"image": "https://upload.o2skin.asia/media/1755227359182-1755227356733"
							},
							{
								"key": uuidv4(),
								"label": "Sẹo rỗ do mụn",
								"image": "https://upload.o2skin.asia/media/1755227398198-1755227395747"
							},
							{
								"key": keyManager.getKey('form1_question1_option5'),
								"label": "Khác",
								"image": "https://upload.o2skin.asia/media/1755227430973-1755227428521"
							},
						]
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Vấn đề muốn điều trị"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form1_question1'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form1_question1_option5'),
						"placeholder": "Nhập ngắn gọn",
						"required": false,
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Vấn đề muốn điều trị"])
				},
				{
					"id": keyManager.getKey('form1_question2'),
					"platformId": 1,
					"index": 2,
					"label": "Trong các vấn đề sau, bạn muốn ưu tiên điều trị theo thứ tự như thế nào?",
					"type": ClinicFieldType.CHOICE_RANKING,
					"metadata": {
						"required": true,
						"options": [
							{
								"key": uuidv4(),
								"label": "Mụn trứng cá",
							},
							{
								"key": uuidv4(),
								"label": "Thâm mụn",
							},
							{
								"key": uuidv4(),
								"label": "Sẹo rỗ",
							}
						]
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Ưu tiên điều trị số 1", "Ưu tiên điều trị số 2", "Ưu tiên điều trị số 3"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 3,
					"label": "Bạn bị mụn bao lâu rồi?",
					"type": ClinicFieldType.CHOICE_SINGLE_TITLE,
					"metadata": {
						"options": [
							{
								"label": "Dưới 6 tháng",
								"image": "https://upload.o2skin.asia/media/1756086928054-1756086926869"
							},
							{
								"label": "Từ 6 tháng đến 1 năm",
								"image": "https://upload.o2skin.asia/media/1756086963801-1756086962832"
							},
							{
								"label": "Từ 1 năm đến 3 năm",
								"image": "https://upload.o2skin.asia/media/1757318625741-1757318623601"
							},
							{
								"label": "Hơn 3 năm",
								"image": "https://upload.o2skin.asia/media/1757318640525-1757318638500"
							},
						],
						"required": true,
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Thời gian bị mụn/sẹo"])
				},
				// {
				// 	"id": uuidv4(),
				// 	"platformId": 1,
				// 	"index": 4,
				// 	"label": "Lịch sử điều trị mụn trước đây",
				// 	"type": ClinicFieldType.CHOICE_MULTI,
				// 	"metadata": {
				// 		"options": [
				// 			{
				// 				"label": "Có điều trị với Bác sĩ da liễu (bệnh viện/phòng khám)",
				// 			},
				// 			{
				// 				"label": "Có điều trị tại Spa (không có bác sĩ)",
				// 			},
				// 			{
				// 				"label": "Tự điều trị tại nhà",
				// 			},
				// 			{
				// 				"label": "Chưa từng điều trị",
				// 			},
				// 		],
				// 		"required": true,
				// 	},
				// 	"isActive": true
				// }
			]
		},
		{
			"platformId": 1,
			"index": 2,
			"name": "KỲ VỌNG & MỨC ĐỘ SẴN SÀNG",
			"type": ClinicFormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"id": keyManager.getKey('form2_question1'),
					"platformId": 1,
					"index": 1,
					"label": "Bạn khó chịu với vấn đề nào?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"required": true,
						"options": [
							{
								"key": uuidv4(),
								"label": "Điều trị nhiều lần nhưng chưa thấy hiệu quả",
							},
							{
								"key": uuidv4(),
								"label": "Bị tái phát nhiều lần sau khi điều trị thành công",
							},
							{
								"key": keyManager.getKey('form2_question1_option_khac'),
								"label": "Khác",
							},
						]
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Vấn đề khó chịu"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 2,
					"label": "Bạn mong muốn hướng điều trị nào sau đây",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"required": true,
						"options": [
							{
								"label": "Ưu tiên sử dụng sản phẩm bôi thoa mỗi sáng - tối tại nhà (bận rộn, muốn  hạn chế đi lại tái khám)",
							},
							{
								"label": "Ưu tiên sử dụng các dịch vụ tại phòng khám hơn (vì ngại bôi thoa nhiều)",
							},
							{
								"label": "Ưu tiên sử dụng thuốc uống theo chỉ định của bác sĩ",
							},
							{
								"label": "Kết hợp nhiều phương pháp trên (tuỳ tình trạng) để đạt hiệu quả cao nhất",
							},
							{
								"label": "Không rõ, tuỳ theo chỉ định của bác sĩ",
							},
						]
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Hướng điều trị mong muốn"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 3,
					"label": "Bạn thấy giải pháp điều trị nào sau đây phù hợp với bạn nhất",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Điều trị với các phương pháp cơ bản, tiết kiệm (hiệu quả có thể đến chậm hơn)",
							},
							{
								"label": "Điều trị với các phương pháp hiệu quả nhanh/công nghệ cao",
							},
							{
								"label": "Cân đối giữa hiệu quả và chi phí vừa phải",
							}
						],
						"required": true,
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Giải pháp điều trị mong muốn"])
				},
				{
					"id": keyManager.getKey('form2_question4'),
					"platformId": 1,
					"index": 4,
					"label": "Dưới đây là những rào cản thường gặp của việc điều trị, bạn nghĩ điều gì sẽ là rào cản của bạn",
					"type": ClinicFieldType.CHOICE_MULTI,
					"metadata": {
						"options": [
							{
								"key": uuidv4(),
								"label": "Hay quên uống thuốc, thoa thuốc",
							},
							{
								"key": uuidv4(),
								"label": "Ngại uống thuốc",
							},
							{
								"key": uuidv4(),
								"label": "Khó có thể thay đổi thói quen ăn uống, sinh hoạt chưa lành mạnh",
							},
							{
								"key": uuidv4(),
								"label": "Không thể thay đổi môi trường sống/làm việc bất lợi, có hại cho da",
							},
							{
								"key": uuidv4(),
								"label": "Không tránh nắng được",
							},
							{
								"key": uuidv4(),
								"label": "Chi phí còn hạn chế",
							},
							{
								"key": keyManager.getKey('form2_question4_option7'),
								"label": "Khác",
							},
						],
						"required": true,
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Rào cản khi điều trị"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form2_question4'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form2_question4_option7'),
						"placeholder": "Hãy điền thêm rào cản điều trị",
						"required": false,
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Rào cản khi điều trị"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form2_question1'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form2_question1_option_khac'),
						"placeholder": "Hãy điền thêm vấn đề khiến bạn khó chịu",
						"required": false,
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Vấn đề khó chịu"])
				},
			]
		},
		{
			"platformId": 1,
			"index": 3,
			"name": "QUY TRÌNH CHĂM SÓC DA TẠI NHÀ",
			"type": ClinicFormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 1,
					"label": "Vui lòng sắp xếp số thứ tự sử dụng sản phẩm tại đây",
					"type": ClinicFieldType.TAB,
					"metadata": {
						"required": true,
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại sản phẩm", "Thứ tự chăm sóc da ban ngày", "Thứ tự chăm sóc da ban đêm"])
				},
			]
		},
		{
			"platformId": 1,
			"index": 4,
			"name": "THÓI QUEN CHĂM SÓC DA & VỆ SINH",
			"type": ClinicFormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 1,
					"title": "Trang điểm & Mỹ phẩm",
					"label": "Tần suất bạn trang điểm (kể cả chỉ dùng kem nền, kem che khuyết điểm, hoặc kem chống nắng có màu) là bao nhiêu?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"required": true,
						"options": [
							{
								"label": "Hầu như mỗi ngày (5-7 ngày/tuần)",
								"image": "https://upload.o2skin.asia/media/1755249575841-1755249572092"
							},
							{
								"label": "Vài lần một tuần (2-4 ngày/tuần)",
								"image": "https://upload.o2skin.asia/media/1755249601768-1755249598703"
							},
							{
								"label": "Thỉnh thoảng, khi có dịp đặc biệt (1-2 lần/tháng)",
								"image": "https://upload.o2skin.asia/media/1755249635471-1755249631530"
							},
							{
								"label": "Rất hiếm khi hoặc không bao giờ trang điểm",
								"image": "https://upload.o2skin.asia/media/1756120303718-1756120300475"
							},
						],
						"optionItemFieldForm": "Trang điểm"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 2,
					"title": "Thói quen xử lý mụn",
					"label": "Bạn có thường xuyên sờ, cạy, hoặc tự nặn mụn trên mặt không?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Rất thường xuyên (Hầu như mỗi ngày / Hơn 4 lần/tuần)",
								"image": "https://upload.o2skin.asia/media/1755249812562-1755249808990"
							},
							{
								"label": "Thường xuyên (Vài lần một tuần / Khoảng 2-4 lần/tuần)",
								"image": "https://upload.o2skin.asia/media/1755249842905-1755249839572"
							},
							{
								"label": "Thỉnh thoảng (Vài lần một tháng / Khoảng 1-2 lần/tháng)",
								"image": "https://upload.o2skin.asia/media/1755249867457-1755249862590"
							},
							{
								"label": "Rất hiếm khi hoặc không bao giờ tự cạy, nặn mụn",
								"image": "https://upload.o2skin.asia/media/1755249886715-1755249883373"
							}
						],
						"required": true,
						"optionItemFieldForm": "Thói quen sờ, cạy, nặn mụn"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 3,
					"title": "Vệ sinh vật dụng cá nhân",
					"label": "Bạn có thường xuyên vệ sinh (giặt/lau chùi) các vật dụng sau đây không?",
					"image": "https://upload.o2skin.asia/media/1755249962375-1755249955610",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Rất thường xuyên (Mỗi ngày hoặc 2-3 ngày/lần)",
							},
							{
								"label": "Thường xuyên (Mỗi tuần hoặc 2 tuần/lần)",
							},
							{
								"label": "Thỉnh thoảng (Mỗi tháng hoặc vài tháng/lần)",
							},
							{
								"label": "Rất hiếm khi hoặc không bao giờ vệ sinh",
							}
						],
						"required": true,
						"optionItemFieldForm": "Vệ sinh vật dụng cá nhân"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				}
			]
		},
		{
			"platformId": 1,
			"index": 5,
			"name": "YẾU TỐ NỘI TIẾT & TÌNH TRẠNG BỆNH LÝ",
			"type": ClinicFormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 1,
					"title": "Chu kỳ kinh nguyệt",
					"label": "Chu kỳ kinh nguyệt của bạn cách nhau bao nhiêu ngày? (Tính từ ngày đầu tiên hành kinh của chu kỳ này đến ngày đầu tiên hành kinh của chu kỳ tiếp theo)",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"object": "female",
						"required": true,
						"options": [
							{
								"label": "Ít hơn 21 ngày",
								"image": "https://upload.o2skin.asia/media/1757752742198-1757752742019"
							},
							{
								"label": "Từ 21-35 ngày",
								"image": "https://upload.o2skin.asia/media/1756119883606-1756119880138"
							},
							{
								"label": "Hơn 35 ngày",
								"image": "https://upload.o2skin.asia/media/1758160908734-1758160908447"
							},
							{
								"label": "Tùy tháng, không ổn định (lúc ngắn, lúc dài)",
								"image": "https://upload.o2skin.asia/media/1756120139680-1756120136886"
							},
						],
						"optionItemFieldForm": "Chu kỳ kinh nguyệt"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"platformId": 1,
					"index": 2,
					"label": "Khi đến kỳ kinh nguyệt, bạn có thường bị nổi đồng loạt nhiều mụn viêm không?",
					"title": 'Chu kỳ kinh nguyệt',
					"image": "https://upload.o2skin.asia/media/1755251031478-1755251027122",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"required": true,
						"object": "female",
						"options": [
							{
								"label": "Không có sự thay đổi (hoặc chỉ nổi rải rác vài nốt viêm)",
							},
							{
								"label": "Đồng loạt nổi nhiều mụn viêm, trước khi hành kinh 1 tuần hoặc tuần hành kinh",
							},
							{
								"label": "Cả trước và trong kỳ đều nổi nhiều mụn viêm",
							},
							{
								"label": "Không chắc / Không để ý",
							}
						],
						"optionItemFieldForm": "Bùng phát mụn khi đến chu kỳ kinh"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 3,
					"title": "Kế hoạch mang thai",
					"label": "Bạn đang có kế hoạch mang thai không?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"object": "female",
						"options": [
							{
								"label": "Đang mang thai",
								"image": "https://upload.o2skin.asia/media/1755251159818-1755251156319"
							},
							{
								"label": "Đang mong muốn có thai (không tránh thai)",
								"image": "https://upload.o2skin.asia/media/1755251187596-1755251184593"
							},
							{
								"label": "Có dự định mang thai trong 6–12 tháng tới",
								"image": "https://upload.o2skin.asia/media/1755251224541-1755251220675"
							},
							{
								"label": "Không có kế hoạch mang thai trong vòng 1 năm tới",
								"image": "https://upload.o2skin.asia/media/1755251250513-1755251247570"
							}
						],
						"required": true,
						"optionItemFieldForm": "Kế hoạch mang thai"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 4,
					"title": "Kế hoạch mang thai",
					"label": "Trong vòng 1 năm qua, bạn có sử dụng thuốc tránh thai không?",
					"image": "https://upload.o2skin.asia/media/1755251350377-1755251347211",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"object": "female",
						"options": [
							{
								"label": "Không sử dụng",
							},
							{
								"label": "Có sử dụng và đang dùng đến hiện tại",
							},
							{
								"label": "Có sử dụng, nhưng đã ngưng dưới 6 tháng",
							},
							{
								"label": "Có sử dụng, nhưng đã ngưng hơn 6 tháng",
							}
						],
						"required": true,
						"optionItemFieldForm": "Có sử dụng thuốc tránh thai"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 5,
					"title": "Căng thẳng & Tâm trạng",
					"label": "Gần đây bạn có bị mất ngủ, áp lực , lo âu hoặc cảm thấy tâm trạng không ổn định không?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Rất thường xuyên – hầu như ngày nào cũng có cảm giác căng thẳng",
								"image": "https://upload.o2skin.asia/media/1755251572603-1755251569272"
							},
							{
								"label": "Thỉnh thoảng – tùy thời điểm, có lúc bị stress nhẹ",
								"image": "https://upload.o2skin.asia/media/1755251597243-1755251593709"
							},
							{
								"label": "Hiếm khi – ít khi cảm thấy căng thẳng",
								"image": "https://upload.o2skin.asia/media/1755251626279-1755251623000"
							},
							{
								"label": "Hầu như không bị stress",
								"image": "https://upload.o2skin.asia/media/1755251647601-1755251643450"
							}
						],
						"required": true,
						"optionItemFieldForm": "Căng thẳng, stress"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": keyManager.getKey('form5_question6'),
					"platformId": 1,
					"index": 6,
					"title": "Sử dụng thuốc/TPCN",
					"label": "Trong 6 tháng gần đây bạn có đã/đang sử dụng thuốc điều trị bệnh lý nào khác ngoài mụn trứng cá?",
					"image": "https://upload.o2skin.asia/media/1755251712669-1755251708320",
					"type": ClinicFieldType.CHOICE_MULTI,
					"metadata": {
						"options": [
							{
								"key": uuidv4(),
								"label": "Thuốc có chứa Corticoid (thường dùng để chống viêm, dị ứng, hen suyễn, đau khớp…)",
							},
							{
								"key": uuidv4(),
								"label": "Steroid tăng cơ (thường dùng khi tập gym để tăng cơ nhanh)",
							},
							{
								"key": uuidv4(),
								"label": "Thuốc điều trị lao (Isoniazid, Rifampicin)",
							},
							{
								"key": uuidv4(),
								"label": "Vitamin B6 hoặc B12 liều cao",
							},
							{
								"key": uuidv4(),
								"label": "Thuốc điều trị động kinh (Phenytoin, Carbamazepine)",
							},
							{
								"key": uuidv4(),
								"label": "Thuốc chống trầm cảm(Lithium)",
							},
							{
								"key": uuidv4(),
								"label": "Thuốc ức chế miễn dịch (cyclosporine, azathioprine)",
							},
							{
								"key": keyManager.getKey('form5_question6_option6'),
								"label": "Thuốc khác (ghi rõ tên nếu nhớ)",
							},
							{
								"key": uuidv4(),
								"label": "Không sử dụng bất kỳ loại thuốc nào kể trên",
								"disableAllOtherOptions": true,
							},
						],
						"required": true,
						"optionItemFieldForm": "Thuốc sử dụng trong 6 tháng gần đây"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form5_question6'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form5_question6_option6'),
						"placeholder": "Hãy điền tên thuốc",
						"required": false,
						"optionItemFieldForm": "Thuốc sử dụng trong 6 tháng gần đây"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": keyManager.getKey('form5_question7'),
					"platformId": 1,
					"index": 7,
					"title": "Sử dụng thuốc/TPCN",
					"label": "Trong 6 tháng gần đây, bạn có sử dụng thực phẩm chức năng (whey, protein, leucine, khác) nào không?",
					"image": "https://upload.o2skin.asia/media/1755251925956-1755251921866",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"key": keyManager.getKey("form5_question7_option1"),
								"label": "Đang sử dụng",
							},
							{
								"key": keyManager.getKey("form5_question7_option2"),
								"label": "Đã ngưng",
							},
							{
								"key": keyManager.getKey("form5_question7_option3"),
								"label": "Không sử dụng",
							}
						],
						"required": true,
						"optionItemFieldForm": "TPCN sử dụng trong 6 tháng gần đây"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form5_question7'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form5_question7_option1'),
						"placeholder": "Vui lòng kể tên sản phẩm",
						"required": false,
						"optionItemFieldForm": "TPCN sử dụng trong 6 tháng gần đây"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form5_question7'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form5_question7_option2'),
						"placeholder": "Vui lòng kể tên TPCN (ngưng bao lâu?)",
						"required": false,
						"optionItemFieldForm": "TPCN sử dụng trong 6 tháng gần đây"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 8,
					"title": "Yếu tố di truyền",
					"label": "Trong gia đình bạn (ba mẹ, anh chị em ruột) có ai từng bị mụn hoặc để lại sẹo rỗ không?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Có - mụn nặng và có để lại sẹo rỗ",
								"image": "https://upload.o2skin.asia/media/1755252525056-1755252519474"
							},
							{
								"label": "Có - từng bị mụn nhưng không bị sẹo rỗ.",
								"image": "https://upload.o2skin.asia/media/1755252561155-1755252556621"
							},
							{
								"label": "Không - không ai bị mụn hay sẹo rỗ",
								"image": "https://upload.o2skin.asia/media/1756087458179-1756087455725"
							},
							{
								"label": "Không chắc / Không để ý",
								"image": "https://upload.o2skin.asia/media/1756087485212-1756087484024"
							}
						],
						"required": true,
						"optionItemFieldForm": "Tiền sử mụn trong gia đình (ba mẹ, anh chị em ruột)"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": keyManager.getKey("form5_question9"),
					"platformId": 1,
					"index": 9,
					"title": "Tiền sử dị ứng/kích ứng",
					"label": "Bạn có từng bị dị ứng/ kích ứng?",
					"image": "https://upload.o2skin.asia/media/1756087586792-1756087585372",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"key": keyManager.getKey("form5_question9_option1"),
								"label": "Có",
							},
							{
								"key": keyManager.getKey("form5_question9_option2"),
								"label": "Không",
							}
						],
						"required": true,
						"optionItemFieldForm": "Tiền sử dị ứng/kích ứng"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form5_question9'),
					"platformId": 1,
					"index": 1,
					"label": "Tác nhân gây dị ứng/kích ứng là",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form5_question9_option1'),
						"placeholder": "Nhập tác nhân",
						"required": false,
						"optionItemFieldForm": "Tiền sử dị ứng/kích ứng"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form5_question9'),
					"platformId": 1,
					"index": 2,
					"label": "Biểu hiện khi đó (nổi mẩn đỏ, mày đay, sưng môi sưng mắt, khó thở đau bụng, shock phản vệ)",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form5_question9_option1'),
						"placeholder": "Nhập biểu hiện",
						"required": false,
						"optionItemFieldForm": "Tiền sử dị ứng/kích ứng"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": keyManager.getKey("form5_question10"),
					"platformId": 1,
					"index": 10,
					"title": "Bệnh lý kèm theo",
					"label": "Bạn có đang gặp tình trạng bệnh lý hay vấn đề sức khỏe nào khác cùng lúc không? (Ví dụ: viêm mũi dị ứng, viêm xoang, tăng huyết áp, đau dạ dày, trào ngược dạ dày - thực quản,…)",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"key": keyManager.getKey("form5_question10_option1"),
								"label": "Có",
							},
							{
								"key": uuidv4(),
								"label": "Không",
							}
						],
						"required": true,
						"optionItemFieldForm": "Bệnh lý kèm theo"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form5_question10'),
					"platformId": 1,
					"index": 1,
					"label": "Nhập tên bệnh lý kèm theo",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form5_question10_option1'),
						"placeholder": "Nhập tên bệnh lý kèm theo",
						"required": false,
						"optionItemFieldForm": "Bệnh lý kèm theo"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
			]
		},
		{
			"platformId": 1,
			"index": 6,
			"name": "THÓI QUEN SINH HOẠT & ĂN UỐNG",
			"type": ClinicFormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 1,
					"title": "Chế độ ăn uống",
					"label": "Chế độ ăn của bạn có thường xuyên dùng các món nhiều dầu mỡ, béo bão hòa không? (ví dụ: thức ăn nhanh, đồ chiên xào, thực phẩm đóng gói chế biến sẵn như xúc xích, đồ hộp...)",
					"image": "https://upload.o2skin.asia/media/1755574459364-1755574456260",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"required": true,
						"options": [
							{
								"label": "Rất thường xuyên – gần như mỗi ngày",
							},
							{
								"label": "Thường xuyên – khoảng 3–5 lần/tuần",
							},
							{
								"label": "Thỉnh thoảng – khoảng 1–2 lần/tuần",
							},
							{
								"label": "Hiếm khi hoặc hầu như không sử dụng",
							},
						],
						"optionItemFieldForm": "Ăn các món nhiều dầu mỡ, béo bão hòa"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 2,
					"title": "Chế độ ăn uống",
					"label": "Bạn có thường sử dụng sữa động vật và các chế phẩm từ sữa (sữa tươi, sữa đặc, sữa chua, phô mai...) không?",
					"image": "https://upload.o2skin.asia/media/1755574641766-1755574634783",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Rất thường xuyên – gần như mỗi ngày",
							},
							{
								"label": "Thường xuyên – khoảng 3–5 lần/tuần",
							},
							{
								"label": "Thỉnh thoảng – khoảng 1–2 lần/tuần",
							},
							{
								"label": "Hiếm khi hoặc hầu như không sử dụng",
							}
						],
						"required": true,
						"optionItemFieldForm": "Sử dụng sữa động vật và các chế phẩm từ sữa"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 3,
					"title": "Chế độ ăn uống",
					"label": "Bạn có thường sử dụng các loại thực phẩm có chỉ số đường huyết (GI) cao không? (Ví dụ: bánh mì trắng, bánh kẹo, nước ngọt, trà sữa, trái cây ngọt như sầu riêng, mít, dưa hấu..)",
					"image": "https://upload.o2skin.asia/media/1755574843532-1755574838572",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Rất thường xuyên – gần như mỗi ngày",
							},
							{
								"label": "Thường xuyên – khoảng 3–5 lần/tuần",
							},
							{
								"label": "Thỉnh thoảng – khoảng 1–2 lần/tuần",
							},
							{
								"label": "Hiếm khi hoặc hầu như không sử dụng",
							}
						],
						"required": true,
						"optionItemFieldForm": "Sử dụng các loại thực phẩm có chỉ số đường huyết (GI) cao"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 4,
					"title": "Chế độ ăn uống",
					"label": "Trung bình mỗi ngày bạn uống bao nhiêu nước lọc?",
					"image": "https://upload.o2skin.asia/media/1755574929327-1755574924847",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Dưới 1 lít/ngày",
							},
							{
								"label": "1 – dưới 1,5 lít/ngày",
							},
							{
								"label": "1,5 – dưới 2 lít/ngày",
							},
							{
								"label": "Từ 2 lít trở lên/ngày",
							}
						],
						"required": true,
						"optionItemFieldForm": "Lượng nước uống trung bình mỗi ngày"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": keyManager.getKey("form6_question5"),
					"platformId": 1,
					"index": 5,
					"title": "Giấc ngủ",
					"label": "Bạn thường đi ngủ vào khoảng mấy giờ vào buổi tối?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"label": "Ngủ rất khuya (Sau 12 giờ đêm)",
								"image": "https://upload.o2skin.asia/media/1755575117169-1755575112219"
							},
							{
								"label": "Ngủ lúc khuya (Từ 11 giờ đêm đến 12 giờ đêm)",
								"image": "https://upload.o2skin.asia/media/1755575265924-1755575257721",
							},
							{
								"label": "Ngủ sớm (Trước 11 giờ đêm)",
								"image": "https://upload.o2skin.asia/media/1755575301316-1755575299141",
								"skipNextQuestion": true,
							},
							{
								"label": "Giờ giấc ngủ không cố định, rất thất thường",
								"image": "https://upload.o2skin.asia/media/1755575359697-1755575356311"
							}
						],
						"required": true,
						"optionItemFieldForm": "Thời điểm đi ngủ"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": keyManager.getKey("form6_question6"),
					"platformId": 1,
					"index": 6,
					"title": "Giấc ngủ",
					"label": "Lý do chính khiến bạn thường xuyên đi ngủ muộn là gì?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"key": uuidv4(),
								"label": "Do công việc/học tập (làm thêm, học bài thi, làm deadline...)",
								"image": "https://upload.o2skin.asia/media/1755575590034-1755575586697"
							},
							{
								"key": uuidv4(),
								"label": "Do giải trí cá nhân (xem phim, lướt mạng xã hội, chơi game...)",
								"image": "https://upload.o2skin.asia/media/1755575631350-1755575628391",
							},
							{
								"key": uuidv4(),
								"label": "Do căng thẳng, lo âu, hoặc khó ngủ",
								"image": "https://upload.o2skin.asia/media/1755575678148-1755575674973"
							},
							{
								"key": uuidv4(),
								"label": "Do thói quen (không buồn ngủ sớm, muốn tận hưởng thời gian riêng tư...)",
								"image": "https://upload.o2skin.asia/media/1755575720430-1755575716104"
							},
							{
								"key": keyManager.getKey("form6_question6_option5"),
								"label": "Lý do khác",
								"image": "https://upload.o2skin.asia/media/1755575758532-1755575756679"
							}
						],
						"required": true,
						"optionItemFieldForm": "Thời điểm đi ngủ",
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"]),
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form6_question6'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form6_question6_option5'),
						"placeholder": "Vui lòng mô tả ngắn gọn",
						"required": false,
					},
					"isActive": true,
				},
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 7,
					"title": "Giấc ngủ",
					"label": "Chất lượng giấc ngủ của bạn như thế nào?",
					'image': "https://upload.o2skin.asia/media/1756088061122-1756088059786",
					"type": ClinicFieldType.CHOICE_MULTI,
					"metadata": {
						"options": [
							{
								"label": "Ngủ đủ 7–8 tiếng mỗi đêm",
							},
							{
								"label": "Ngủ ít hơn 6 tiếng mỗi đêm",
							},
							{
								"label": "Dễ vào giấc, ngủ liền mạch",
							},
							{
								"label": "Khó vào giấc, trằn trọc trước khi ngủ",
							},
							{
								"label": "Hay tỉnh dậy giữa đêm, ngủ không sâu giấc",
							},
							{
								"label": "Thức dậy thấy tỉnh táo, sảng khoái",
							},
							{
								"label": "Thức dậy cảm thấy mệt mỏi, uể oải",
							},
						],
						"required": true,
						"optionItemFieldForm": "Chất lượng giấc ngủ"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": keyManager.getKey("form6_question8"),
					"platformId": 1,
					"index": 8,
					"title": "Hút thuốc lá",
					"label": "Bạn có hút thuốc lá không?",
					"type": ClinicFieldType.CHOICE_SINGLE,
					"metadata": {
						"options": [
							{
								"key": keyManager.getKey("form6_question8_option1"),
								"label": "Có hút thuốc lá thường xuyên (hàng ngày)",
								"image": "https://upload.o2skin.asia/media/1755576048613-1755576045348"
							},
							{
								"key": uuidv4(),
								"label": "Có hút thuốc lá thỉnh thoảng (vài lần/tuần hoặc vài lần/tháng)",
								"image": "https://upload.o2skin.asia/media/1755576182260-1755576179263",
							},
							{
								"key": uuidv4(),
								"label": "Không hút thuốc lá, nhưng thường xuyên hít phải khói thuốc (hút thuốc thụ động)",
								"image": "https://upload.o2skin.asia/media/1755576218757-1755576214788"
							},
							{
								"key": uuidv4(),
								"label": "Không hút thuốc lá và ít khi tiếp xúc với khói thuốc",
								"image": "https://upload.o2skin.asia/media/1755576266288-1755576256804"
							}
						],
						"required": true,
						"optionItemFieldForm": "Hút thuốc lá"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form6_question8'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form6_question8_option1'),
						"placeholder": "Bao nhiêu điếu/ngày",
						"required": false,
						"optionItemFieldForm": "Hút thuốc lá"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
			]
		},
		{
			"platformId": 1,
			"index": 7,
			"name": "MÔI TRƯỜNG & NGHỀ NGHIỆP",
			"type": ClinicFormType.MEDICAL_RECORD,
			"isActive": true,
			"fields": [
				{
					"id": uuidv4(),
					"platformId": 1,
					"index": 1,
					"title": "Môi trường sống",
					"label": "Nơi ở của bạn có các đặc điểm nào sau đây không?",
					"type": ClinicFieldType.CHOICE_MULTI,
					"metadata": {
						"required": true,
						"options": [
							{
								"label": "Thường xuyên có nhiều bụi bẩn, khí thải (công nghiệp, giao thông), hoặc khói thuốc lá.",
								"image": "https://upload.o2skin.asia/media/1755576510765-1755576508712"
							},
							{
								"label": "Môi trường nóng bức và có độ ẩm cao",
								"image": "https://upload.o2skin.asia/media/1755576548360-1755576544606"
							},
							{
								"label": "Thường xuyên tiếp xúc với ánh nắng mặt trời có cường độ UV cao",
								"image": "https://upload.o2skin.asia/media/1755576582481-1755576577821"
							},
							{
								"label": "Nguồn nước sinh hoạt có nhiều cặn hoặc nghi ngờ ô nhiễm",
								"image": "https://upload.o2skin.asia/media/1755576612977-1755576610537"
							},
							{
								"label": "Môi trường sạch sẽ, thoáng mát, ít tiếp xúc với các yếu tố trên",
								"image": "https://upload.o2skin.asia/media/1755576647950-1755576639813"
							},
						],
						"optionItemFieldForm": "Môi trường sống"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": keyManager.getKey("form7_question2"),
					"platformId": 1,
					"index": 2,
					"title": "Nghề nghiệp",
					"label": "Nghề nghiệp hiện tại của bạn có đặc thù nào dưới đây không?",
					"type": ClinicFieldType.CHOICE_MULTI,
					"metadata": {
						"options": [
							{
								"key": uuidv4(),
								"label": "Thường xuyên ở môi trường nóng ẩm, đổ nhiều mồ hôi (ví dụ: vận động viên, huấn luận viên, vũ công, lính cứu hoả, đầu bếp,...)",
								"image": "https://upload.o2skin.asia/media/1755576859268-1755576856857"
							},
							{
								"key": uuidv4(),
								"label": "Thường xuyên tiếp xúc với hóa chất, dầu mỡ, bụi bẩn công nghiệp (ví dụ: đầu bếp, thợ cơ khí, công nhân nhà máy lọc dầu/làm đường nhựa,...).",
								"image": "https://upload.o2skin.asia/media/1755576887880-1755576882817"
							},
							{
								"key": uuidv4(),
								"label": "Phải đeo khẩu trang liên tục hoặc có các vật dụng gây ma sát/áp lực lên da (ví dụ: nhân viên y tế, tiếp viên,phục vụ nhà hàng/khách sạn, nhân viên phòng LAB, người đội nón bảo hiểm...).",
								"image": "https://upload.o2skin.asia/media/1755576914750-1755576912207"
							},
							{
								"key": uuidv4(),
								"label": "Lịch trình làm việc thất thường, đặc biệt là phải làm ca đêm (ví dụ: tiếp viên hàng không, bảo vệ, nhân viên khách sạn/nhà hàng/bar/club...).",
								"image": "https://upload.o2skin.asia/media/1755576965311-1755576962743"
							},
							{
								"key": uuidv4(),
								"label": "Thường xuyên tiếp xúc trực tiếp với ánh nắng mặt trời (ví dụ: Nông dân, công nhân, nhân viên giao hàng, công an giao thông, hướng dẫn viên du lịch,...).",
								"image": "https://upload.o2skin.asia/media/1755576986857-1755576984891"
							},
							{
								"key": keyManager.getKey("form7_question2_option5"),
								"label": "Nghề nghiệp khác",
								"image": "https://upload.o2skin.asia/media/1755577009836-1755577007946"
							}
						],
						"required": true,
						"optionItemFieldForm": "Nghề nghiệp"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
				{
					"id": uuidv4(),
					"parentId": keyManager.getKey('form7_question2'),
					"platformId": 1,
					"index": 1,
					"label": "",
					"type": ClinicFieldType.TEXT,
					"metadata": {
						"key": keyManager.getKey('form7_question2_option5'),
						"placeholder": "Vui lòng nhập ngắn gọn",
						"required": false,
						"optionItemFieldForm": "Nghề nghiệp"
					},
					"isActive": true,
					"linkFieldFormIds": await getLinkFieldFormIds(["Loại yếu tố"])
				},
			]
		},
	]

	const informationCollectionFormsQuery = await prisma.clinicServiceForm.findMany({
		where: {
			platformId: 1,
			type: ClinicFormType.MEDICAL_RECORD
		}
	});

	const checkDeletedForms = informationCollectionFormsQuery.filter((form) => !medicalRecordForms.find((f) => f.name === form.name));

	if (checkDeletedForms.length > 0) {
		await prisma.clinicServiceForm.updateMany({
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

		const existedForm = await prisma.clinicServiceForm.findFirst({
			where: {
				platformId: 1,
				type: ClinicFormType.MEDICAL_RECORD,
				name: formInfo.name
			},
			include: {
				fields: true
			}
		});

		if (!existedForm) {
			const createdForm = await prisma.clinicServiceForm.create({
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
			const updatedForm = await prisma.clinicServiceForm.update({
				where: {
					id: existedForm.id
				},
				data: {
					...formInfo,
				}
			});

			const existedFields = existedForm.fields.map((field) => field.id);

			await prisma.clinicServiceField.updateMany({
				where: {
					id: {
						in: existedFields
					}
				},
				data: {
					isActive: false
				}
			});

			await prisma.clinicServiceField.createMany({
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
	await createMedicalRecordFormsV2();
}

main()
	.catch((e) => {
		throw e;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});