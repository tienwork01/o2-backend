export const FILE_UPLOAD_PATH = {
  FILE_1_0: 'https://staging.o2skin.asia/forms/1-0.pdf',
  FILE_1_1: 'https://staging.o2skin.asia/forms/1-1.pdf',
  FILE_1_2: 'https://staging.o2skin.asia/forms/1-2.pdf',
  FILE_1_3: 'https://staging.o2skin.asia/forms/1-3.pdf',
  FILE_1_4: 'https://staging.o2skin.asia/forms/1-4.pdf',
  FILE_1_5: 'https://staging.o2skin.asia/forms/1-5.pdf',
  FILE_1_6: 'https://staging.o2skin.asia/forms/1-6.pdf',

  FILE_2_0: 'https://staging.o2skin.asia/forms/2-0.pdf',
  FILE_2_1: 'https://staging.o2skin.asia/forms/2-1.pdf',
  FILE_2_2_1: 'https://staging.o2skin.asia/forms/2-2-1.pdf',
  FILE_2_2_2: 'https://staging.o2skin.asia/forms/2-2-2.pdf',
  FILE_2_3_1: 'https://staging.o2skin.asia/forms/2-3-1.pdf',
  FILE_2_3_2: 'https://staging.o2skin.asia/forms/2-3-2.pdf',

  FILE_3_0: 'https://staging.o2skin.asia/forms/3-0.pdf',
  FILE_3_1_1: 'https://staging.o2skin.asia/forms/3-1-1.pdf',
  FILE_3_1_2: 'https://staging.o2skin.asia/forms/3-1-2.pdf',
  FILE_3_2: 'https://staging.o2skin.asia/forms/3-2.pdf',
  FILE_3_3: 'https://staging.o2skin.asia/forms/3-3.pdf',
  FILE_3_4_1: 'https://staging.o2skin.asia/forms/3-4-1.pdf',
  FILE_3_4_2: 'https://staging.o2skin.asia/forms/3-4-2.pdf',

  FILE_4_0: 'https://staging.o2skin.asia/forms/4-0.pdf',
  FILE_4_1_1: 'https://staging.o2skin.asia/forms/4-1-1.pdf',
  FILE_4_1_2: 'https://staging.o2skin.asia/forms/4-1-2.pdf',
  FILE_4_2: 'https://staging.o2skin.asia/forms/4-2.pdf',

  FILE_5_0: 'https://staging.o2skin.asia/forms/5-0.pdf',
  FILE_5_1_1: 'https://staging.o2skin.asia/forms/5-1-1.pdf',
  FILE_5_1_2: 'https://staging.o2skin.asia/forms/5-1-2.pdf',
  FILE_5_2: 'https://staging.o2skin.asia/forms/5-2.pdf',
  FILE_5_3: 'https://staging.o2skin.asia/forms/5-3.pdf',
  FILE_5_4: 'https://staging.o2skin.asia/forms/5-4.pdf',
  FILE_5_5_1: 'https://staging.o2skin.asia/forms/5-5-1.pdf',
  FILE_5_5_2: 'https://staging.o2skin.asia/forms/5-5-2.pdf',
  FILE_5_6: 'https://staging.o2skin.asia/forms/5-6.pdf',
}

export const RESPONSE_RESULT = {
  RESULT_1_1: [FILE_UPLOAD_PATH.FILE_1_0, FILE_UPLOAD_PATH.FILE_1_1],
  RESULT_1_2: [FILE_UPLOAD_PATH.FILE_1_0, FILE_UPLOAD_PATH.FILE_1_2],
  RESULT_1_3: [FILE_UPLOAD_PATH.FILE_1_0, FILE_UPLOAD_PATH.FILE_1_4],
  RESULT_1_4: [FILE_UPLOAD_PATH.FILE_1_0, FILE_UPLOAD_PATH.FILE_1_3],
  RESULT_1_5: [FILE_UPLOAD_PATH.FILE_1_0, FILE_UPLOAD_PATH.FILE_1_5],
  RESULT_1_6: [FILE_UPLOAD_PATH.FILE_1_0, FILE_UPLOAD_PATH.FILE_1_6],

  RESULT_2_1: [FILE_UPLOAD_PATH.FILE_3_0, FILE_UPLOAD_PATH.FILE_3_1_1, FILE_UPLOAD_PATH.FILE_3_1_2],
  RESULT_2_2: [FILE_UPLOAD_PATH.FILE_3_0, FILE_UPLOAD_PATH.FILE_3_2],
  RESULT_2_3: [FILE_UPLOAD_PATH.FILE_3_0, FILE_UPLOAD_PATH.FILE_3_3],
  RESULT_2_4: [FILE_UPLOAD_PATH.FILE_3_0, FILE_UPLOAD_PATH.FILE_3_4_1, FILE_UPLOAD_PATH.FILE_3_4_2],
  RESULT_2_5: [FILE_UPLOAD_PATH.FILE_4_0, FILE_UPLOAD_PATH.FILE_4_1_1, FILE_UPLOAD_PATH.FILE_4_1_2],
  RESULT_2_6: [FILE_UPLOAD_PATH.FILE_4_0, FILE_UPLOAD_PATH.FILE_4_2],

  RESULT_3_1: [FILE_UPLOAD_PATH.FILE_5_0, FILE_UPLOAD_PATH.FILE_5_1_1, FILE_UPLOAD_PATH.FILE_5_1_2],
  RESULT_3_2: [FILE_UPLOAD_PATH.FILE_5_0, FILE_UPLOAD_PATH.FILE_5_2],
  RESULT_3_3: [FILE_UPLOAD_PATH.FILE_5_0, FILE_UPLOAD_PATH.FILE_5_3],
  RESULT_3_4: [FILE_UPLOAD_PATH.FILE_5_0, FILE_UPLOAD_PATH.FILE_5_4],
  RESULT_3_5: [FILE_UPLOAD_PATH.FILE_5_0, FILE_UPLOAD_PATH.FILE_5_5_1, FILE_UPLOAD_PATH.FILE_5_5_2],
  RESULT_3_6: [FILE_UPLOAD_PATH.FILE_5_0, FILE_UPLOAD_PATH.FILE_5_6],

  RESULT_4_1: [FILE_UPLOAD_PATH.FILE_2_0, FILE_UPLOAD_PATH.FILE_2_1],
  RESULT_4_2: [FILE_UPLOAD_PATH.FILE_2_0, FILE_UPLOAD_PATH.FILE_2_3_1, FILE_UPLOAD_PATH.FILE_2_3_2],
}

export const FORM_NAME_MAPPING = {
  RESULT_1: 'Nội tiết và bệnh lý',
  RESULT_2: 'Thói quen cá nhân',
  RESULT_3: 'Chế độ dinh dưỡng',
  RESULT_4: 'Thói quen sinh hoạt',
  RESULT_5: 'Môi trường sống và làm việc',
}

export const FORM = {
  REASON_FORM: 80,
  MEDICAL_HISTORY_FORM: 75,
}

export const ANSWER_VALUES = {
  Q25_A: 'Có - mụn nặng và có để lại sẹo rỗ',
  Q25_B: 'Có - từng bị mụn nặng nhưng không bị sẹo rỗ.',
  Q35_A: 'Thường xuyên có nhiều bụi bẩn, khí thải (công nghiệp, giao thông), hoặc khói thuốc lá',
  Q35_D: 'Nguồn nước sinh hoạt có nhiều cặn hoặc nghi ngờ ô nhiễm',
  Q36_A: 'Thường xuyên ở môi trường nóng ẩm, đổ nhiều mồ hôi (ví dụ: vận động viên, huấn luận viên, vũ công, lính cứu hoả, đầu bếp,...)',
  Q36_B: 'Thường xuyên tiếp xúc với hóa chất, dầu mỡ, bụi bẩn công nghiệp (ví dụ: đầu bếp, thợ cơ khí, công nhân nhà máy lọc dầu/làm đường nhựa,...)',
  Q36_C: 'Phải đeo khẩu trang liên tục hoặc có các vật dụng gây ma sát/áp lực lên da (ví dụ: nhân viên y tế, tiếp viên,phục vụ nhà hàng/khách sạn, nhân viên phòng LAB, người đội nón bảo hiểm...)',
  Q36_D: 'Lịch trình làm việc thất thường, đặc biệt là phải làm ca đêm (ví dụ: tiếp viên hàng không, bảo vệ, nhân viên khách sạn/nhà hàng/bar/club...)'
}

export const REASON_STRINGS = {
  REASON_1_1: 'Mụn nội tiết',
  REASON_1_2: 'mang thai',
  REASON_1_4: 'Sử dụng thuốc tránh thai',
  REASON_1_3: 'Căng thẳng, stress',
  REASON_1_5: 'Sử dụng TPCN sinh mụn',
  REASON_1_6: 'Di truyền',

  REASON_3_1: 'Chế độ ăn nhiều dầu mỡ, béo bão hòa',
  REASON_3_2: 'Sử dụng nhiều sữa động vật và các chế phẩm từ sữa',
  REASON_3_3: 'Sử dụng nhiều thực phẩm có chỉ số (GI) cao',
  REASON_3_4: 'Uống ít nước',

  REASON_4_1_1: 'Thức khuya',
  REASON_4_1_2: 'Chất lượng giấc ngủ kém',

  REASON_4_2: 'Hút thuốc lá',

  REASON_2_1: 'Trang điểm thường xuyên',
  REASON_2_2: 'Thói quen sờ, cạy, nặn mụn'
}

export const GENERAL_GUIDE_URL = 'https://staging.o2skin.asia/forms/general.pdf';
export const PREVIEW_URLS: Record<string, string> = {
  '1': 'https://upload.o2skin.asia/forms/1765193666641-1-preview',
  '2': 'https://upload.o2skin.asia/forms/1765193737642-2-preview',
  '3': 'https://upload.o2skin.asia/forms/1765193771782-3-preview',
  '4': 'https://upload.o2skin.asia/forms/1765193795532-4-preview',
  '5': 'https://upload.o2skin.asia/forms/1765193823350-5-preview',
  '0': 'https://upload.o2skin.asia/media/1765194550936-1765194550176',
};