// Dữ liệu GIẢ cho giao diện mẫu GĐ3–GĐ4. Bộ tiêu chí là bộ thật (Phụ lục VI v2.0); người và lượt trừ là giả định.
import raw from "./tieu-chi-chung.json"

export type Scope = "CA_NHAN" | "DON_VI" | "CONG_TY"
export type LienDoi = "MANDATORY" | "OPTIONAL" | "NONE"
export type Rule = "STANDARD" | "PROGRESSIVE_STEP_1" | "PROGRESSIVE_STEP_2" | "PROGRESSIVE_STEP_3" | "SUSPEND_HTNV_3_6_MONTHS" | "CUSTOM_SCORE_10_100"
export type Crit = {
  ma_tieu_chi: string; ma_phu_luc_goc: string; nhom_linh_vuc: string; nhom_nghiep_vu: string; pham_vi_ap_dung: Scope[]
  doi_tuong_ap_dung: string; hanh_vi_vi_pham: string; don_vi_tinh: string; diem_tru_atd: number; diem_tru_htnv: number
  muc_do_lien_doi: { mode: LienDoi; mo_ta: string }; xu_ly_dac_biet: { rule_code: Rule; mo_ta: string }; ghi_chu_ky_thuat: string | null
  rieng?: string // tiêu chí riêng của phòng
}
export const CATALOG = (raw as { data: Crit[] }).data
export const linhVuc = (c: Crit) => c.nhom_linh_vuc.slice(0, 1)
export const LINH_VUC = [...new Set(CATALOG.map((c) => c.nhom_linh_vuc))]
export const DOI_TUONG = [...new Set(CATALOG.map((c) => c.doi_tuong_ap_dung))].sort()
export const crit = (ma: string) => CATALOG.find((c) => c.ma_tieu_chi === ma) ?? RIENG.find((c) => c.ma_tieu_chi === ma)!

// Tiêu chí riêng của phòng (minh họa F3 vẫn giữ)
export const RIENG: Crit[] = [
  { ...CATALOG[0], ma_tieu_chi: "VH-01", ma_phu_luc_goc: "", nhom_linh_vuc: "Riêng – Phân xưởng Vận hành", nhom_nghiep_vu: "Trực ca", pham_vi_ap_dung: ["CA_NHAN"], doi_tuong_ap_dung: "Phân xưởng Vận hành", hanh_vi_vi_pham: "Không ghi sổ kiểm tra thiết bị đầu ca", don_vi_tinh: "Lần", diem_tru_atd: 5, diem_tru_htnv: 5, muc_do_lien_doi: { mode: "NONE", mo_ta: "Không liên đới (Chỉ trừ cá nhân)" }, xu_ly_dac_biet: { rule_code: "STANDARD", mo_ta: "Không" }, ghi_chu_ky_thuat: null, rieng: "Phân xưởng Vận hành" },
]

export const DEPTS = [
  { id: 1, name: "Phân xưởng Vận hành", head: "QL01" },
  { id: 2, name: "Phân xưởng Sửa chữa", head: "QL02" },
  { id: 3, name: "Phòng Kỹ thuật – An toàn", head: "QL03" },
  { id: 4, name: "Phòng Kế hoạch – Vật tư", head: "QL04" },
  { id: 5, name: "Phòng Tổ chức – Hành chính", head: "QL05" },
  { id: 6, name: "Phòng Tài chính – Kế toán", head: null as string | null },
]
const NAMES = ["Nguyễn Văn An", "Lê Văn Bình", "Phạm Thị Cúc", "Đỗ Minh Đức", "Hoàng Văn Em", "Vũ Thị Giang", "Trần Văn Hải", "Bùi Thị Hoa", "Đặng Quốc Khánh", "Ngô Thị Lan", "Phan Văn Minh", "Lý Thị Nga", "Mai Văn Phúc", "Tô Thị Quyên", "Hồ Văn Sơn", "Dương Thị Tâm", "Võ Văn Uy", "Châu Thị Vân", "Lâm Văn Xuân", "Quách Thị Yến"]
const HEADS = ["Nguyễn Hữu Phước", "Trịnh Văn Quang", "Lương Thị Hằng", "Cao Văn Lực", "Đinh Thị Mỹ"]
export type Emp = { code: string; name: string; dept: number; title: string; head?: boolean }
export const EMPS: Emp[] = [
  ...HEADS.map((n, i) => ({ code: `QL0${i + 1}`, name: n, dept: i + 1, title: "Trưởng đơn vị", head: true })),
  ...NAMES.map((n, i) => ({ code: `NV${String(i + 1).padStart(3, "0")}`, name: n, dept: (i % 6) + 1, title: i % 6 === 0 ? "Vận hành viên" : "Chuyên viên" })),
]
export const empOf = (code: string) => EMPS.find((e) => e.code === code)!
export const deptOf = (id: number) => DEPTS.find((d) => d.id === id)!

// 12 tháng gần nhất, mới nhất trước
export const MONTHS = Array.from({ length: 12 }, (_, i) => { const m = 12 - i; return `${String(m).padStart(2, "0")}/2026` })
export const CURRENT = MONTHS[0]

export type Kind = "ca-nhan" | "lien-doi-truong" | "lien-doi-tap-the"
export type Ded = {
  id: number; kind: Kind; month: string; date: string; emp: string | null; dept: number; ma: string; atd: number; htnv: number
  kpi: boolean; status: "active" | "cancelled"; by: string; of?: string; bienBan?: string; catHtnv?: number; feedback?: "wait" | "keep"
}

// Sinh lượt trừ giả định, cố định (không ngẫu nhiên mỗi lần mở)
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const POOL = CATALOG.filter((c) => c.pham_vi_ap_dung.includes("CA_NHAN") && c.xu_ly_dac_biet.rule_code === "STANDARD" && c.diem_tru_atd + c.diem_tru_htnv <= 100)
const LIGHT = POOL.filter((c) => c.diem_tru_atd <= 20 && c.diem_tru_htnv <= 20)
export const DEDS: Ded[] = []
let nextId = 1
function add(d: Omit<Ded, "id" | "kind" | "kpi" | "status" | "atd" | "htnv"> & { atd?: number; htnv?: number; status?: Ded["status"]; noLienDoi?: boolean; optional?: boolean }) {
  const c = crit(d.ma)
  const atd = d.atd ?? c.diem_tru_atd, htnv = d.htnv ?? c.diem_tru_htnv
  const base: Ded = { id: nextId++, kind: "ca-nhan", month: d.month, date: d.date, emp: d.emp, dept: d.dept, ma: d.ma, atd, htnv, kpi: c.pham_vi_ap_dung.includes("CONG_TY"), status: d.status ?? "active", by: d.by, bienBan: d.bienBan, catHtnv: d.catHtnv, feedback: d.feedback }
  DEDS.push(base)
  const mode = c.muc_do_lien_doi.mode
  if (d.noLienDoi || mode === "NONE" || (mode === "OPTIONAL" && !d.optional)) return
  const head = deptOf(d.dept).head
  const half = (n: number) => Math.round(n * 5) / 10
  if (head && head !== d.emp && !c.muc_do_lien_doi.mo_ta.startsWith("Ghi nhận điểm thi đua"))
    DEDS.push({ ...base, id: nextId++, kind: "lien-doi-truong", emp: head, atd: half(atd), htnv: half(htnv), kpi: false, of: d.emp ?? undefined, feedback: undefined })
  DEDS.push({ ...base, id: nextId++, kind: "lien-doi-tap-the", emp: null, atd: half(atd), htnv: half(htnv), kpi: false, of: d.emp ?? undefined, feedback: undefined })
}
MONTHS.forEach((m, mi) => {
  const n = mi === 0 ? 10 : 5 + Math.floor(rnd() * 6)
  for (let i = 0; i < n; i++) {
    const e = EMPS[5 + Math.floor(rnd() * NAMES.length)]
    const from = rnd() < 0.92 ? LIGHT : POOL
    const c = from[Math.floor(rnd() * from.length)]
    const day = 1 + Math.floor(rnd() * (mi === 0 ? 12 : 27))
    add({ month: m, date: `${String(day).padStart(2, "0")}/${m}`, emp: e.code, dept: e.dept, ma: c.ma_tieu_chi, by: HEADS[e.dept - 1] ?? "Trần Văn IT", optional: rnd() < 0.2 })
  }
})
// Các tình huống tiêu biểu trong tháng hiện tại
add({ month: CURRENT, date: `03/${CURRENT}`, emp: "NV001", dept: 1, ma: "A.II.03.1", by: HEADS[0] })
add({ month: CURRENT, date: `09/${CURRENT}`, emp: "NV001", dept: 1, ma: "A.II.03.2", by: HEADS[0], feedback: "wait" })
add({ month: CURRENT, date: `04/${CURRENT}`, emp: "NV003", dept: 3, ma: "A.II.06.1", by: HEADS[2] })
add({ month: CURRENT, date: `05/${CURRENT}`, emp: "NV007", dept: 1, ma: "D.I.01.1", by: HEADS[0] })
add({ month: CURRENT, date: `08/${CURRENT}`, emp: "NV016", dept: 4, ma: "C.I.01", by: HEADS[3] })
add({ month: CURRENT, date: `10/${CURRENT}`, emp: "NV005", dept: 5, ma: "K.01", atd: 40, htnv: 40, bienBan: "BB-07/2026 Hội đồng thi đua", by: "Trần Văn IT" })
add({ month: MONTHS[2], date: `14/${MONTHS[2]}`, emp: "NV011", dept: 5, ma: "I.02", by: "Trần Văn IT", catHtnv: 3 })
add({ month: CURRENT, date: `11/${CURRENT}`, emp: "QL02", dept: 2, ma: "B.V.06", atd: 50, htnv: 50, by: "Trần Văn IT", noLienDoi: true })
add({ month: CURRENT, date: `02/${CURRENT}`, emp: "NV002", dept: 2, ma: "B.V.04.2", by: HEADS[1], status: "cancelled" })

// ---- Điểm ----
export const SETTINGS = { start: 100, good: 100, fair: 80, lienDoi: 50 }
export type Grade = "good" | "fair" | "warn"
export const grade = (s: number): Grade => (s >= SETTINGS.good ? "good" : s >= SETTINGS.fair ? "fair" : "warn")
export const gradeLabel: Record<Grade, string> = { good: "Tốt", fair: "Khá", warn: "Cần nhắc nhở" }
const r1 = (n: number) => Math.round(n * 10) / 10

/** Tháng m nằm trong thời gian cắt HTNV của người này? */
export function catHtnv(code: string, m: string) {
  const idx = MONTHS.indexOf(m)
  return DEDS.some((d) => d.emp === code && d.status === "active" && d.catHtnv && MONTHS.indexOf(d.month) > idx && MONTHS.indexOf(d.month) - idx <= d.catHtnv)
}
export function score(code: string, m: string) {
  const list = DEDS.filter((d) => d.emp === code && d.month === m && d.status === "active" && d.kind !== "lien-doi-tap-the")
  const atd = r1(SETTINGS.start - list.reduce((s, d) => s + d.atd, 0))
  const cut = catHtnv(code, m)
  const htnv = cut ? 0 : r1(SETTINGS.start - list.reduce((s, d) => s + d.htnv, 0))
  return { atd, htnv, count: list.length, cut, lostAtd: r1(SETTINGS.start - atd), lostHtnv: r1(list.reduce((s, d) => s + d.htnv, 0)) }
}
export function collective(dept: number, m: string) {
  const list = DEDS.filter((d) => d.kind === "lien-doi-tap-the" && d.dept === dept && d.month === m && d.status === "active")
  return { atd: r1(SETTINGS.start - list.reduce((s, d) => s + d.atd, 0)), htnv: r1(SETTINGS.start - list.reduce((s, d) => s + d.htnv, 0)), count: list.length }
}
export const deptEmps = (dept: number) => EMPS.filter((e) => e.dept === dept)
export const avg = (ns: number[]) => (ns.length ? r1(ns.reduce((a, b) => a + b, 0) / ns.length) : 0)
export const fmt = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 })
