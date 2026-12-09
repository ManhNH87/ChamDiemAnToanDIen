import { ChevronRight, Plus, Search, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { go, type ScreenProps } from "@/shell/types"
import { api, type Board, type Dept, type Grade, type ScoreRow, type Settings } from "./api"
import { DeptSelect, useDepts } from "./dialogs"
import { EmployeeDetail } from "./NhanVien"
import { fmt, gradeLabel, GradeBadge, Loadable, set, useApi, useMeta, useStore } from "./store"
import { can } from "./session"

const open = (id: number) => { set({ empId: id }); go("chi-tiet") }

/** Lọc theo phòng và ô tìm (chưa lọc xếp loại) */
function useRows(board: Board) {
  const s = useStore()
  const q = s.search.trim().toLowerCase()
  const rows = board.rows
    .filter((r) => s.deptId === "all" || r.employee.dept_id === s.deptId)
    .filter((r) => !q || r.employee.code.toLowerCase().includes(q) || r.employee.name.toLowerCase().includes(q))
  const shown = s.grade === "all" ? rows : rows.filter((r) => r.grade === s.grade)
  return { s, rows, shown }
}

function Header({ locked, settings }: { locked?: boolean; settings?: Settings }) {
  const { month } = useMeta()
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="mr-auto">
        <h2 className="font-heading text-primary text-xl font-bold">Bảng điểm an toàn tháng {month}</h2>
        <p className="text-muted-foreground text-sm">Mỗi người bắt đầu tháng với {fmt(settings?.start ?? 100)} điểm.{locked && " Tháng này đã khóa."}</p>
      </div>
      {can("deduct") && <Button onClick={() => set({ tru: {} })}><Plus /> Trừ điểm</Button>}
    </div>
  )
}

function Filters({ dept = true }: { dept?: boolean }) {
  const s = useStore()
  const { meta, month } = useMeta()
  return (
    <div className="flex flex-wrap gap-2">
      <InputGroup className="w-64">
        <InputGroupAddon><Search /></InputGroupAddon>
        <InputGroupInput placeholder="Tìm mã hoặc tên nhân viên" value={s.search} onChange={(e) => set({ search: e.target.value })} />
      </InputGroup>
      <NativeSelect value={month} onChange={(e) => set({ month: e.target.value })}>
        {(meta?.months ?? [month]).map((m) => <NativeSelectOption key={m} value={m}>Tháng {m}</NativeSelectOption>)}
      </NativeSelect>
      {dept && <DeptSelect all value={s.deptId} onChange={(v) => set({ deptId: v })} />}
    </div>
  )
}

/** 4 con số bấm được, mỗi số lọc đúng những người nó đếm */
function Stats({ rows, settings }: { rows: ScoreRow[]; settings: Settings }) {
  const s = useStore()
  const items: { id: Grade | "all"; label: string; n: number; cls: string }[] = [
    { id: "all", label: "Tổng nhân viên", n: rows.length, cls: "text-primary" },
    { id: "good", label: `Tốt (từ ${fmt(settings.good)} điểm)`, n: rows.filter((r) => r.grade === "good").length, cls: "text-green-700" },
    { id: "fair", label: `Khá (${fmt(settings.fair)} – dưới ${fmt(settings.good)})`, n: rows.filter((r) => r.grade === "fair").length, cls: "text-amber-700" },
    { id: "warn", label: `Cần nhắc nhở (dưới ${fmt(settings.fair)})`, n: rows.filter((r) => r.grade === "warn").length, cls: "text-red-700" },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((it) => (
        <button key={it.id} type="button" onClick={() => set({ grade: it.id })}
          className={`bg-card rounded-md border p-3 text-left transition ${s.grade === it.id ? "border-primary ring-primary/25 ring-2" : "hover:border-primary/50"}`}>
          <div className="text-muted-foreground text-xs">{it.label}</div>
          <div className={`text-2xl font-bold tabular-nums ${it.cls}`}>{it.n}</div>
        </button>
      ))}
    </div>
  )
}

function NoRows() {
  return <Empty className="border"><EmptyHeader><EmptyTitle>Không có nhân viên phù hợp</EmptyTitle><EmptyDescription>Thử đổi bộ lọc hoặc từ khóa tìm.</EmptyDescription></EmptyHeader></Empty>
}

function EmpTable({ rows, showDept = true }: { rows: ScoreRow[]; showDept?: boolean }) {
  if (!rows.length) return <NoRows />
  return (
    <div className="bg-card rounded-md border">
      <Table>
        <TableHeader className="bg-secondary"><TableRow>
          <TableHead>Nhân viên</TableHead>{showDept && <TableHead>Phòng ban</TableHead>}
          <TableHead className="text-right">Số lần bị trừ</TableHead><TableHead className="text-right">Điểm bị trừ</TableHead>
          <TableHead className="text-right">Điểm còn lại</TableHead><TableHead>Xếp loại</TableHead><TableHead className="w-24" />
        </TableRow></TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.employee.id} className="cursor-pointer" onClick={() => open(r.employee.id)}>
              <TableCell>
                <div className="font-medium">{r.employee.name} {!r.employee.active && <Badge variant="outline">Đã nghỉ</Badge>}</div>
                <div className="text-muted-foreground text-xs">{[r.employee.code, r.employee.title].filter(Boolean).join(" · ")}</div>
              </TableCell>
              {showDept && <TableCell>{r.employee.dept_name}</TableCell>}
              <TableCell className="text-right tabular-nums">{r.count || ""}</TableCell>
              <TableCell className="text-right tabular-nums">{r.lost ? `−${fmt(r.lost)}` : ""}</TableCell>
              <TableCell className="text-right text-base font-semibold tabular-nums">{fmt(r.score)}</TableCell>
              <TableCell><GradeBadge grade={r.grade} /></TableCell>
              <TableCell className="text-right">
                {r.employee.active && can("deduct") && <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); set({ tru: { empId: r.employee.id } }) }}>Trừ điểm</Button>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** A: bảng là trung tâm */
function VariantA({ board }: { board: Board }) {
  const { rows, shown } = useRows(board)
  return <><Stats rows={rows} settings={board.settings} /><Filters /><EmpTable rows={shown} /></>
}

/** B: danh sách bên trái, chi tiết bên phải */
function VariantB({ board }: { board: Board }) {
  const { s, rows, shown } = useRows(board)
  const sel = shown.find((r) => r.employee.id === s.empId)?.employee.id ?? shown[0]?.employee.id
  return (
    <>
      <Stats rows={rows} settings={board.settings} />
      <Filters />
      {!shown.length ? <NoRows /> : (
        <div className="grid items-start gap-4 lg:grid-cols-[340px_1fr]">
          <div className="bg-card max-h-[640px] overflow-y-auto rounded-md border">
            {shown.map((r) => (
              <button key={r.employee.id} type="button" onClick={() => set({ empId: r.employee.id })}
                className={`flex w-full items-center gap-3 border-b border-l-[3px] px-3 py-2.5 text-left last:border-b-0 ${r.employee.id === sel ? "border-l-[var(--evn-red)] bg-secondary" : "hover:bg-muted border-l-transparent"}`}>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{r.employee.name} {!r.employee.active && <Badge variant="outline">Đã nghỉ</Badge>}</div>
                  <div className="text-muted-foreground truncate text-xs">{r.employee.code} · {r.employee.dept_name}{r.count ? ` · ${r.count} lần bị trừ` : ""}</div>
                </div>
                <div className="flex flex-col items-end gap-0.5"><span className="font-semibold tabular-nums">{fmt(r.score)}</span><GradeBadge grade={r.grade} /></div>
                <ChevronRight className="text-muted-foreground size-4" />
              </button>
            ))}
          </div>
          {sel && <EmployeeDetail empId={sel} compact />}
        </div>
      )}
    </>
  )
}

function deptCards(depts: Dept[], rows: ScoreRow[]) {
  return depts.map((d) => {
    const list = rows.filter((r) => r.employee.dept_id === d.id)
    const avg = list.length ? list.reduce((a, r) => a + r.score, 0) / list.length : 0
    return { d, n: list.length, avg: Math.round(avg * 10) / 10, good: list.filter((r) => r.grade === "good").length, fair: list.filter((r) => r.grade === "fair").length, warn: list.filter((r) => r.grade === "warn").length }
  })
}

/** C: lưới thẻ phòng ban ở đầu, bấm thẻ để lọc */
function VariantC({ board }: { board: Board }) {
  const { s, rows, shown } = useRows(board)
  const depts = useDepts().data ?? []
  const count = (g: Grade | "all") => (g === "all" ? rows.length : rows.filter((r) => r.grade === g).length)
  return (
    <>
      <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        {deptCards(depts, board.rows).map((x) => (
          <button key={x.d.id} type="button" onClick={() => set({ deptId: s.deptId === x.d.id ? "all" : x.d.id, grade: "all" })}
            className={`bg-card rounded-md border border-t-[3px] p-3 text-left ${s.deptId === x.d.id ? "border-t-[var(--evn-red)] ring-primary/25 ring-2" : "border-t-primary hover:shadow-sm"}`}>
            <div className="text-primary line-clamp-2 min-h-9 text-xs font-semibold uppercase">{x.d.name}</div>
            <div className="mt-1 text-2xl font-bold tabular-nums">{x.n ? fmt(x.avg) : ""}</div>
            <div className="text-muted-foreground text-xs">{x.n ? `điểm TB · ${x.n} người` : "Chưa có nhân viên"}</div>
            {x.n > 0 && <div className="mt-2 flex flex-wrap gap-x-2 text-xs"><span className="text-green-700">{x.good} Tốt</span><span className="text-amber-700">{x.fair} Khá</span><span className="text-red-700">{x.warn} Nhắc nhở</span></div>}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Filters dept={false} />
        <Tabs value={s.grade} onValueChange={(v) => set({ grade: v as Grade | "all" })}>
          <TabsList variant="line">
            {(["all", "good", "fair", "warn"] as const).map((g) => (
              <TabsTrigger key={g} value={g}>{g === "all" ? "Tất cả" : gradeLabel[g]} <Badge variant="secondary">{count(g)}</Badge></TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <EmpTable rows={[...shown].sort((a, b) => a.score - b.score)} showDept={s.deptId === "all"} />
    </>
  )
}

export function BangDiem({ variant }: ScreenProps) {
  const { month } = useMeta()
  const q = useApi(() => (month ? api.board(month) : new Promise<never>(() => {})), [month])
  return (
    <>
      <Header locked={q.data?.locked} settings={q.data?.settings} />
      <Loadable q={q}>
        {(board) => board.rows.length === 0 && !board.locked ? (
          <Empty className="border">
            <EmptyHeader><EmptyMedia variant="icon"><Users /></EmptyMedia><EmptyTitle>Chưa có nhân viên</EmptyTitle>
              <EmptyDescription>Vào Danh mục để thêm phòng ban, nhân viên và tiêu chí trừ điểm.</EmptyDescription></EmptyHeader>
            <EmptyContent><Button onClick={() => go("danh-muc")}>Mở Danh mục</Button></EmptyContent>
          </Empty>
        ) : variant.id === "a" ? <VariantA board={board} /> : variant.id === "b" ? <VariantB board={board} /> : <VariantC board={board} />}
      </Loadable>
    </>
  )
}
