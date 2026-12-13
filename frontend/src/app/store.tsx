import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { AlertCircle, RotateCw } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Deduction, Grade, LdMode, Rule, Scope } from "./api"

// ---- Trạng thái giao diện dùng chung (bộ lọc, hộp thoại đang mở) ----
type State = {
  month: string; deptId: number | "all"; grade: Grade | "all"; search: string
  gradeKind: "atd" | "htnv" // xếp loại đang lọc theo điểm nào
  empId?: number // nhân viên đang xem chi tiết
  tru?: { empId?: number } // hộp thoại trừ điểm đang mở
  version: number // tăng sau mỗi lần ghi dữ liệu để các màn hình tải lại
}
let state: State = { month: "", deptId: "all", grade: "all", gradeKind: "atd", search: "", version: 0 }
const subs = new Set<() => void>()
export const useStore = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state)
export const set = (patch: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) }
  subs.forEach((f) => f())
}
/** Gọi sau khi thêm, sửa, hủy để mọi màn hình lấy dữ liệu mới */
export const refresh = () => set((s) => ({ version: s.version + 1 }))

/** Lấy dữ liệu từ máy chủ, tự tải lại khi deps hoặc version đổi */
export function useApi<T>(load: () => Promise<T>, deps: unknown[]) {
  const { version } = useStore()
  const [data, setData] = useState<T>()
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(true)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let live = true
    setLoading(true); setError(undefined)
    load().then((d) => { if (live) setData(d) }).catch((e: Error) => { if (live) setError(e.message) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version, retry])
  return { data, error, loading, reload: () => setRetry((r) => r + 1) }
}

/** Khung hiện đang tải / báo lỗi / nội dung */
export function Loadable<T>({ q, children, rows = 5 }: { q: { data?: T; error?: string; loading: boolean; reload: () => void }; children: (d: T) => ReactNode; rows?: number }) {
  if (q.error) return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>Không tải được dữ liệu</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-3">{q.error}<Button size="sm" variant="outline" onClick={q.reload}><RotateCw /> Thử lại</Button></AlertDescription>
    </Alert>
  )
  if (q.data === undefined) return <div className="flex flex-col gap-2">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
  return <>{children(q.data)}</>
}

// ---- Bố cục A/B/C: mỗi người tự chọn, trình duyệt nhớ lựa chọn ----
const LAYOUT_KEY = "cham-diem-bo-cuc"
export const savedLayout = () => { try { return localStorage.getItem(LAYOUT_KEY) ?? undefined } catch { return undefined } }
export const saveLayout = (id: string) => { try { localStorage.setItem(LAYOUT_KEY, id) } catch { /* bỏ qua */ } }

// ---- Định dạng ----
export const fmt = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 })
export const dmy = (iso?: string | null) => (iso ? iso.split("-").reverse().join("/") : "")
export const monthOf = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`

/** Điểm trừ dạng "−20" hoặc "0" */
export const neg = (n: number) => (n ? `−${fmt(n)}` : "0")
/** Điểm của một lượt trừ: "ATĐ −20, HTNV 0" */
export const pts = (d: { atd: number; htnv: number }) => `ATĐ ${neg(d.atd)}, HTNV ${neg(d.htnv)}`
export const SCOPE_LABEL: Record<Scope, string> = { CA_NHAN: "Cá nhân", DON_VI: "Đơn vị", CONG_TY: "Công ty" }
export const LD_LABEL: Record<LdMode, string> = { MANDATORY: "Bắt buộc", OPTIONAL: "Gợi ý", NONE: "Không" }
export const RULE_LABEL: Record<Rule, string> = {
  STANDARD: "Thường", PROGRESSIVE_STEP_1: "Lũy tiến – lần 1", PROGRESSIVE_STEP_2: "Lũy tiến – lần 2", PROGRESSIVE_STEP_3: "Lũy tiến – lần 3",
  SUSPEND_HTNV_3_6_MONTHS: "Cắt HTNV 3–6 tháng", CUSTOM_SCORE_10_100: "Điểm tùy chỉnh 10–100",
}

export const gradeLabel: Record<Grade, string> = { good: "Tốt", fair: "Khá", warn: "Cần nhắc nhở" }
const tone = { ok: "bg-green-100 text-green-800", warn: "bg-amber-100 text-amber-900", bad: "bg-red-100 text-red-800" }
export function GradeBadge({ grade }: { grade: Grade }) {
  return <Badge className={grade === "good" ? tone.ok : grade === "fair" ? tone.warn : tone.bad}>{gradeLabel[grade]}</Badge>
}
export function CutBadge() {
  return <Badge className={tone.bad}>Đang cắt HTNV</Badge>
}
/** Điểm HTNV: đang cắt thì hiện nhãn thay cho xếp loại */
export function HtnvGrade({ r }: { r: { grade_htnv: Grade; cut: boolean } }) {
  return r.cut ? <CutBadge /> : <GradeBadge grade={r.grade_htnv} />
}
/** Lượt liên đới: ghi rõ loại và do lỗi của ai */
export function KindNote({ d }: { d: Deduction }) {
  if (d.kind === "personal") return d.kpi ? <Badge className={tone.bad}>KPI Công ty</Badge> : null
  return <span className="text-muted-foreground text-xs">{d.kind_label}{d.of_name && ` · Do lỗi của ${d.of_name} (${d.of_code})`}</span>
}
export function StateBadge({ d }: { d: Deduction }) {
  if (d.status === "cancelled") return <Badge variant="outline">Đã hủy</Badge>
  if (d.feedback && !d.feedback.reply) return <Badge className={tone.warn}>Chờ trả lời</Badge>
  return <Badge className={tone.ok}>Hiệu lực</Badge>
}

// ---- Ngày hôm nay, tháng hiện tại, danh sách tháng (lấy từ máy chủ một lần) ----
import { api, type Meta } from "./api"
let metaCache: Promise<Meta> | undefined
export function useMeta() {
  const s = useStore()
  const [meta, setMeta] = useState<Meta>()
  useEffect(() => {
    metaCache ??= api.meta()
    metaCache.then((m) => { setMeta(m); if (!state.month) set({ month: m.current_month }) }).catch(() => { metaCache = undefined })
  }, [])
  return { meta, month: s.month || meta?.current_month || "" }
}
