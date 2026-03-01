type CallStatus = 'miss' | 'metAgent';
type EndStatus = 'cus' | 'system';
type MissedReason = 'missed_customer' | 'missed_agent_device' | 'missed_agent_reject' | 'missed_agent_timeout';

export interface CallResponse {
  code: string;
  numFound: number;
  calls: {
    call_id: string; // ID cuộc gọi, duy nhất trên toàn hệ thống
    caller: string; // Người gọi
    called: string; // Người nghe
    user_id: number; // ID chuyên viên
    agent_id: number; // Số IP phone của chuyên viên
    group_id: number; // Id của bộ phận của chuyên viên
    call_type: 0 | 1; // Kiểu cuộc gọi có 2 giá trị 0 hoặc 1
    start_time: Date; // Thời điểm bắt đầu
    end_time: Date; // Thời điểm kết thúc
    status: CallStatus; // Tình trạng cuộc gọi có 2 giá trị: 'miss', 'metAgent'
    wait_time: string; // Thời gian chờ nhận cuộc gọi (ISO 8601 duration format)
    hold_time: string; // Thời gian giữ máy (ISO 8601 duration format)
    talk_time: string; // Thời gian đàm thoại (ISO 8601 duration format)
    end_status: EndStatus; // Trạng thái kết thúc, có 2 giá trị: 'cus', 'system'
    ticket_id: number; // ID phiếu ghi
    missed_reason?: MissedReason; // Trạng thái nhỡ có 4 trạng thái
    last_agent_id?: number; // Chuyên viên cuối cùng nhận cuộc gọi (optional)
    path?: string; // Đường dẫn file ghi âm (streaming) (optional)
    path_download?: string; // Đường dẫn file ghi âm (dùng để tải về) (optional)
    service_id: number; // Id dịch vụ thoại trên CareSoft
  }[];
}
