import { useSyncExternalStore } from "react"
import { Badge } from "@/components/ui/badge"
import * as m from "./mock"

// Kho dữ liệu nhỏ trong bộ nhớ để giao diện mẫu phản ứng khi bấm (hủy, trả lời, trừ điểm...)
type State = {
  employees: m.Employee[]; criteria: m.Criterion[]; deductions: m.Deduction[]; groups: m.Group[]; logs: m.LogRow[]
  month: string; deptId: string; grade: Grade | "all"; search: string
  empId?: string // nhân viên đang xem chi tiết
  tru?: { empId?: string } // hộp thoại trừ điểm đang mở
  settings: { start: number; good: number; fair: number; maxFail: number; lockMin: number; idleMin: number }
}
let state: State = {
  employees: m.employees, criteria: m.criteria, deductions: m.deductions, groups: m.groups, logs: m.logs,
  month: m.CURRENT_MONTH, deptId: "all", grade: "all", search: "",
  settings: { start: 100, good: 100, fair: 80, maxFail: 5, lockMin: 15, idleMin: 30 },
}
const subs = new Set<() => void>()
export const useStore = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state)
export const set = (patch: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) }
  subs.forEach((f) => f())
}
export const log = (action: string, detail: string) =>
  set((s) => ({ logs: [{ at: `${m.TODAY} ${new Date().toTimeString().slice(0, 5)}`, who: m.ME.name, action, detail }, ...s.logs] }))

// ---- Tính điểm ----
export type Grade = "good" | "fair" | "warn"
export const monthOf = (date: string) => date.slice(3)
export const isLocked = (month: string) => month !== m.CURRENT_MONTH
export const deptName = (id: string) => m.depts.find((d) => d.id === id)?.name ?? ""
export const empOf = (id: string) => state.employees.find((e) => e.id === id)

export function scoreRow(s: State, e: m.Employee, month: string) {
  const list = s.deductions.filter((d) => d.empId === e.id && monthOf(d.date) === month && d.status === "active")
  const lost = list.reduce((a, d) => a + d.points, 0)
  const score = s.settings.start - lost
  const grade: Grade = score >= s.settings.good ? "good" : score >= s.settings.fair ? "fair" : "warn"
  return { emp: e, count: list.length, lost, score, grade }
}
export type ScoreRow = ReturnType<typeof scoreRow>

/** Bảng điểm theo bộ lọc tháng, phòng, tìm kiếm (chưa lọc xếp loại) */
export function useBoard() {
  const s = useStore()
  const q = s.search.trim().toLowerCase()
  const rows = s.employees
    .filter((e) => e.active || s.deductions.some((d) => d.empId === e.id && monthOf(d.date) === s.month))
    .filter((e) => s.deptId === "all" || e.deptId === s.deptId)
    .filter((e) => !q || e.id.toLowerCase().includes(q) || e.name.toLowerCase().includes(q))
    .map((e) => scoreRow(s, e, s.month))
  const shown = s.grade === "all" ? rows : rows.filter((r) => r.grade === s.grade)
  return { s, rows, shown }
}

export const fmt = (n: number) => n.toLocaleString("vi-VN")

export const gradeLabel: Record<Grade, string> = { good: "Tốt", fair: "Khá", warn: "Cần nhắc nhở" }
const tone = {
  ok: "bg-green-100 text-green-800",
  warn: "bg-amber-100 text-amber-900",
  bad: "bg-red-100 text-red-800",
}
export function GradeBadge({ grade }: { grade: Grade }) {
  return <Badge className={grade === "good" ? tone.ok : grade === "fair" ? tone.warn : tone.bad}>{gradeLabel[grade]}</Badge>
}

export function deductionState(d: m.Deduction): { label: string; cls?: string } {
  if (d.status === "cancelled") return { label: "Đã hủy" }
  if (d.feedback && !d.feedback.reply) return { label: "Chờ trả lời", cls: tone.warn }
  if (d.feedback?.reply === "keep") return { label: "Đã trả lời: giữ nguyên" }
  return { label: "Hiệu lực", cls: tone.ok }
}
export function StateBadge({ d }: { d: m.Deduction }) {
  const st = deductionState(d)
  return st.cls ? <Badge className={st.cls}>{st.label}</Badge> : <Badge variant="outline">{st.label}</Badge>
}
