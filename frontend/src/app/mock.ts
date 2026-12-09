// Dữ liệu giả cho giao diện mẫu. Chưa có file mẫu thật: 6 phòng và tiêu chí an toàn điện là giả định.

export type Dept = { id: string; name: string; short: string; manager: string }
export type Employee = { id: string; name: string; deptId: string; title: string; joined: string; active: boolean }
export type Criterion = { deptId: string; code: string; content: string; group: string; points: number; active: boolean }
export type Feedback = { text: string; sentAt: string; reply?: "keep" | "cancel"; replyReason?: string; repliedBy?: string }
export type Deduction = {
  id: string; empId: string; deptId: string; code: string; content: string; points: number
  date: string // dd/mm/yyyy
  note?: string; photo?: boolean; by: string; status: "active" | "cancelled"; cancelReason?: string; cancelledBy?: string
  feedback?: Feedback
}
export type Group = { id: string; name: string; perms: string[] }
export type Account = { empId: string; groupId: string; deptIds: string[]; lastLogin?: string; state: "ok" | "locked" | "must-change" }
export type LogRow = { at: string; who: string; action: string; detail: string }

export const CURRENT_MONTH = "12/2026"
export const MONTHS = ["12/2026", "11/2026", "10/2026", "09/2026", "08/2026", "07/2026"]
export const TODAY = "09/12/2026"
export const ME = { name: "Trần Thị Hoa", role: "Quản trị viên" }

export const depts: Dept[] = [
  { id: "kt", name: "Phòng Kỹ thuật – An toàn", short: "KT", manager: "Phạm Quốc Dũng" },
  { id: "hc", name: "Phòng Tổ chức – Hành chính", short: "HC", manager: "Đỗ Thị Mai" },
  { id: "kh", name: "Phòng Kế hoạch – Vật tư", short: "KH", manager: "Vũ Minh Tuấn" },
  { id: "vh", name: "Phân xưởng Vận hành", short: "VH", manager: "Nguyễn Hữu Thắng" },
  { id: "sc", name: "Phân xưởng Sửa chữa", short: "SC", manager: "Lý Văn Hùng" },
  { id: "cd", name: "Phân xưởng Cơ điện", short: "CĐ", manager: "Hoàng Văn Long" },
]

const raw: [string, string, string, string, string, boolean?][] = [
  ["NV001", "Nguyễn Văn An", "vh", "Trưởng ca", "12/03/2015"],
  ["NV002", "Lê Văn Bình", "vh", "Công nhân vận hành", "01/06/2019"],
  ["NV003", "Trần Minh Châu", "vh", "Công nhân vận hành", "15/08/2020"],
  ["NV004", "Phạm Thị Dung", "vh", "Trực chính", "20/02/2017"],
  ["NV005", "Huỳnh Văn Đạt", "vh", "Công nhân vận hành", "05/01/2022", false],
  ["NV011", "Võ Thành Đức", "sc", "Tổ trưởng sửa chữa", "10/10/2014"],
  ["NV012", "Đặng Văn Giang", "sc", "Thợ sửa chữa điện", "03/04/2018"],
  ["NV013", "Bùi Quang Hải", "sc", "Thợ sửa chữa cơ", "22/07/2021"],
  ["NV014", "Ngô Văn Hiếu", "sc", "Thợ sửa chữa điện", "09/09/2023"],
  ["NV021", "Mai Xuân Hòa", "cd", "Kỹ thuật viên cơ điện", "11/11/2016"],
  ["NV022", "Trịnh Văn Khang", "cd", "Thợ điện", "14/02/2020"],
  ["NV023", "Lâm Thị Lan", "cd", "Thợ điện", "18/05/2022"],
  ["NV024", "Đinh Công Lực", "cd", "Thợ cơ khí", "01/03/2019"],
  ["NV031", "Cao Thị Minh", "kt", "Chuyên viên an toàn", "06/06/2013"],
  ["NV032", "Tạ Quang Nam", "kt", "Kỹ sư điện", "25/12/2018"],
  ["NV033", "Kiều Văn Phúc", "kt", "Kỹ sư thiết bị", "07/07/2021"],
  ["NV041", "Hà Thị Quỳnh", "hc", "Chuyên viên nhân sự", "02/02/2016"],
  ["NV042", "Lưu Văn Sơn", "hc", "Lái xe", "13/09/2019"],
  ["NV043", "Phan Thị Thu", "hc", "Văn thư", "21/04/2022"],
  ["NV051", "Chu Văn Toàn", "kh", "Chuyên viên kế hoạch", "30/01/2017"],
  ["NV052", "Dương Thị Uyên", "kh", "Thủ kho", "16/08/2020"],
  ["NV053", "Lương Văn Vinh", "kh", "Nhân viên vật tư", "27/10/2023"],
]
export const employees: Employee[] = raw.map(([id, name, deptId, title, joined, active]) => ({ id, name, deptId, title, joined, active: active ?? true }))

const baseCriteria: [string, string, string, number][] = [
  ["01", "Không đeo găng, ủng cách điện khi thao tác thiết bị điện", "Trang bị bảo hộ", 10],
  ["02", "Không đội mũ, không mặc quần áo bảo hộ trong khu vực sản xuất", "Trang bị bảo hộ", 5],
  ["03", "Làm việc không có phiếu công tác hoặc lệnh công tác", "Quy trình", 15],
  ["04", "Không treo biển báo, không rào chắn khu vực làm việc", "Quy trình", 5],
  ["05", "Không kiểm tra không còn điện trước khi tiếp đất", "Quy trình", 20],
  ["06", "Vắng họp an toàn đầu ca không lý do", "Kỷ luật", 2],
  ["07", "Để dụng cụ, vật tư sai nơi quy định", "Vệ sinh – ngăn nắp", 2.5],
]
const officeCriteria: [string, string, string, number][] = [
  ["01", "Sử dụng thiết bị điện cá nhân không đúng quy định", "An toàn điện văn phòng", 5],
  ["02", "Không tắt thiết bị điện khi rời phòng làm việc", "An toàn điện văn phòng", 2],
  ["03", "Lấn chiếm lối thoát hiểm, che khuất bình chữa cháy", "Phòng cháy", 5],
  ["04", "Vắng huấn luyện an toàn định kỳ không lý do", "Kỷ luật", 10],
]
export const criteria: Criterion[] = depts.flatMap((d) =>
  (["kt", "vh", "sc", "cd"].includes(d.id) ? baseCriteria : officeCriteria).map(([n, content, group, points]) => ({
    deptId: d.id, code: `${d.short === "CĐ" ? "CD" : d.short}-${n}`, content, group, points, active: !(d.id === "vh" && n === "07"),
  })),
)

const c = (deptId: string, n: string) => criteria.find((x) => x.deptId === deptId && x.code.endsWith(n))!
let seq = 0
const d = (empId: string, n: string, date: string, by: string, extra: Partial<Deduction> = {}): Deduction => {
  const e = employees.find((x) => x.id === empId)!
  const cr = c(e.deptId, n)
  return { id: `L${++seq}`, empId, deptId: e.deptId, code: cr.code, content: cr.content, points: cr.points, date, by, status: "active", ...extra }
}

export const deductions: Deduction[] = [
  // Tháng 12/2026
  d("NV001", "01", "02/12/2026", "Nguyễn Hữu Thắng", { note: "Thao tác cầu dao tủ 6kV không đeo găng", photo: true }),
  d("NV001", "04", "05/12/2026", "Nguyễn Hữu Thắng"),
  d("NV002", "03", "03/12/2026", "Nguyễn Hữu Thắng", { note: "Vào ngăn lộ 471 khi chưa có phiếu", photo: true,
    feedback: { text: "Em đã có phiếu, do tổ trưởng giữ bản giấy. Xin xem lại.", sentAt: "04/12/2026 07:42" } }),
  d("NV002", "06", "07/12/2026", "Nguyễn Hữu Thắng"),
  d("NV003", "02", "01/12/2026", "Nguyễn Hữu Thắng", { status: "cancelled", cancelReason: "Ghi nhầm người", cancelledBy: "Nguyễn Hữu Thắng" }),
  d("NV004", "07", "08/12/2026", "Nguyễn Hữu Thắng"),
  d("NV012", "05", "04/12/2026", "Lý Văn Hùng", { note: "Tiếp đất di động khi chưa thử điện", photo: true }),
  d("NV012", "04", "04/12/2026", "Lý Văn Hùng"),
  d("NV013", "02", "06/12/2026", "Lý Văn Hùng",
    { feedback: { text: "Hôm đó em đang nghỉ giữa ca ngoài khu vực sản xuất.", sentAt: "06/12/2026 16:10", reply: "keep", replyReason: "Camera ghi nhận trong nhà máy lúc 14:20", repliedBy: "Lý Văn Hùng" } }),
  d("NV014", "06", "02/12/2026", "Lý Văn Hùng",
    { status: "cancelled", cancelReason: "Có giấy nghỉ phép", cancelledBy: "Lý Văn Hùng",
      feedback: { text: "Em có đơn nghỉ phép ngày 02/12.", sentAt: "02/12/2026 09:00", reply: "cancel", replyReason: "Có giấy nghỉ phép", repliedBy: "Lý Văn Hùng" } }),
  d("NV022", "01", "03/12/2026", "Hoàng Văn Long", { photo: true }),
  d("NV022", "02", "08/12/2026", "Hoàng Văn Long",
    { feedback: { text: "Mũ bị hỏng quai, em đã báo kho nhưng chưa được cấp mới.", sentAt: "08/12/2026 15:30" } }),
  d("NV023", "07", "05/12/2026", "Hoàng Văn Long"),
  d("NV032", "02", "02/12/2026", "Phạm Quốc Dũng"),
  d("NV042", "03", "01/12/2026", "Đỗ Thị Mai", { note: "Để thùng hàng chắn lối thoát hiểm tầng 1" }),
  d("NV053", "04", "07/12/2026", "Vũ Minh Tuấn"),
  d("NV053", "02", "08/12/2026", "Vũ Minh Tuấn"),
  // Tháng 11/2026 (đã khóa)
  d("NV001", "02", "12/11/2026", "Nguyễn Hữu Thắng"),
  d("NV002", "01", "18/11/2026", "Nguyễn Hữu Thắng"),
  d("NV002", "04", "18/11/2026", "Nguyễn Hữu Thắng"),
  d("NV005", "03", "20/11/2026", "Nguyễn Hữu Thắng"),
  d("NV005", "02", "21/11/2026", "Nguyễn Hữu Thắng"),
  d("NV012", "06", "09/11/2026", "Lý Văn Hùng"),
  d("NV022", "05", "25/11/2026", "Hoàng Văn Long"),
  d("NV043", "02", "14/11/2026", "Đỗ Thị Mai"),
  // Tháng 10/2026
  d("NV002", "02", "03/10/2026", "Nguyễn Hữu Thắng"),
  d("NV013", "01", "17/10/2026", "Lý Văn Hùng"),
]

export const PERMS = [
  { id: "view-all", label: "Xem bảng điểm toàn công ty" },
  { id: "view-dept", label: "Xem bảng điểm phòng mình phụ trách" },
  { id: "deduct", label: "Trừ điểm" },
  { id: "cancel-own", label: "Hủy lượt trừ của mình (trong tháng)" },
  { id: "reply", label: "Trả lời phản hồi" },
  { id: "edit-locked", label: "Sửa, hủy tháng đã khóa" },
  { id: "staff", label: "Quản lý nhân sự, phòng ban" },
  { id: "criteria", label: "Quản lý tiêu chí" },
  { id: "export", label: "Xuất Excel, xem thống kê" },
  { id: "users", label: "Quản lý người dùng, nhóm quyền" },
  { id: "log", label: "Xem nhật ký thao tác" },
  { id: "self", label: "Xem điểm của mình, gửi phản hồi" },
]

export const groups: Group[] = [
  { id: "admin", name: "Quản trị viên", perms: PERMS.map((p) => p.id) },
  { id: "manager", name: "Quản lý phòng", perms: ["view-dept", "deduct", "cancel-own", "reply", "export", "self"] },
  { id: "leader", name: "Ban giám đốc", perms: ["view-all", "export", "log", "self"] },
  { id: "staff", name: "Nhân viên", perms: ["self"] },
]

export const accounts: (Account & { name: string })[] = [
  { empId: "AD01", name: "Trần Thị Hoa", groupId: "admin", deptIds: [], lastLogin: "09/12/2026 07:55", state: "ok" },
  { empId: "QL04", name: "Nguyễn Hữu Thắng", groupId: "manager", deptIds: ["vh"], lastLogin: "09/12/2026 06:40", state: "ok" },
  { empId: "QL05", name: "Lý Văn Hùng", groupId: "manager", deptIds: ["sc"], lastLogin: "08/12/2026 17:02", state: "ok" },
  { empId: "QL06", name: "Hoàng Văn Long", groupId: "manager", deptIds: ["cd"], lastLogin: "08/12/2026 16:21", state: "ok" },
  { empId: "GD01", name: "Bùi Văn Thành", groupId: "leader", deptIds: [], lastLogin: "05/12/2026 09:12", state: "ok" },
  ...employees.map((e, i) => ({
    empId: e.id, name: e.name, groupId: "staff", deptIds: [],
    lastLogin: i % 4 === 3 ? undefined : `0${(i % 8) + 1}/12/2026 0${(i % 3) + 6}:1${i % 6}`,
    state: (i % 4 === 3 ? "must-change" : e.id === "NV013" ? "locked" : "ok") as Account["state"],
  })),
]

export const logs: LogRow[] = [
  { at: "09/12/2026 07:58", who: "Trần Thị Hoa", action: "Đặt lại mật khẩu", detail: "Tài khoản NV024 – Đinh Công Lực" },
  { at: "08/12/2026 15:47", who: "Hoàng Văn Long", action: "Trừ điểm", detail: "NV022 – CD-02 – 5 điểm" },
  { at: "08/12/2026 14:05", who: "Nguyễn Hữu Thắng", action: "Trừ điểm", detail: "NV004 – VH-07 – 2,5 điểm" },
  { at: "07/12/2026 10:31", who: "Lý Văn Hùng", action: "Trả lời phản hồi", detail: "NV013 – SC-02: Giữ nguyên" },
  { at: "06/12/2026 08:12", who: "Trần Thị Hoa", action: "Tải tiêu chí", detail: "Phân xưởng Vận hành: nhận 6, ghi đè 1, bỏ qua 1 dòng lỗi" },
  { at: "05/12/2026 11:00", who: "Trần Thị Hoa", action: "Đổi quyền", detail: "Nhóm Ban giám đốc: thêm Xem nhật ký thao tác" },
  { at: "02/12/2026 10:15", who: "Lý Văn Hùng", action: "Hủy lượt trừ", detail: "NV014 – SC-06: Có giấy nghỉ phép" },
  { at: "01/12/2026 16:40", who: "Nguyễn Hữu Thắng", action: "Hủy lượt trừ", detail: "NV003 – VH-02: Ghi nhầm người" },
  { at: "13/11/2026 09:00", who: "Hệ thống", action: "Khóa tài khoản", detail: "NV013 nhập sai mật khẩu 5 lần" },
]
