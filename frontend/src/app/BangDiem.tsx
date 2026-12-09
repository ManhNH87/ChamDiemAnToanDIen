import { ChevronRight, Plus, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { go, type ScreenProps } from "@/shell/types"
import { depts, MONTHS } from "./mock"
import { DeptSelect, ExportButton } from "./dialogs"
import { EmployeeDetail } from "./NhanVien"
import { deptName, fmt, gradeLabel, GradeBadge, isLocked, monthOf, scoreRow, set, useBoard, useStore, type Grade, type ScoreRow } from "./store"

const open = (id: string) => { set({ empId: id }); go("chi-tiet") }

function Header() {
  const { s } = useBoard()
  const filter = `${s.deptId === "all" ? "tất cả phòng" : deptName(s.deptId)}${s.grade === "all" ? "" : ", " + gradeLabel[s.grade]}`
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="mr-auto">
        <h2 className="font-heading text-primary text-xl font-bold">Bảng điểm an toàn tháng {s.month}</h2>
        <p className="text-muted-foreground text-sm">Mỗi người bắt đầu tháng với {s.settings.start} điểm.{isLocked(s.month) && " Tháng này đã khóa."}</p>
      </div>
      <ExportButton filterText={filter} />
      <Button onClick={() => set({ tru: {} })}><Plus /> Trừ điểm</Button>
    </div>
  )
}

function Filters({ dept = true }: { dept?: boolean }) {
  const s = useStore()
  return (
    <div className="flex flex-wrap gap-2">
      <InputGroup className="w-64">
        <InputGroupAddon><Search /></InputGroupAddon>
        <InputGroupInput placeholder="Tìm mã hoặc tên nhân viên" value={s.search} onChange={(e) => set({ search: e.target.value })} />
      </InputGroup>
      <NativeSelect value={s.month} onChange={(e) => set({ month: e.target.value })}>
        {MONTHS.map((m) => <NativeSelectOption key={m} value={m}>Tháng {m}</NativeSelectOption>)}
      </NativeSelect>
      {dept && <DeptSelect all value={s.deptId} onChange={(v) => set({ deptId: v })} />}
    </div>
  )
}

/** 4 con số bấm được, mỗi số lọc đúng những người nó đếm */
function Stats() {
  const { s, rows } = useBoard()
  const items: { id: Grade | "all"; label: string; n: number; cls: string }[] = [
    { id: "all", label: "Tổng nhân viên", n: rows.length, cls: "text-primary" },
    { id: "good", label: "Tốt (100 điểm)", n: rows.filter((r) => r.grade === "good").length, cls: "text-green-700" },
    { id: "fair", label: "Khá (80 – dưới 100)", n: rows.filter((r) => r.grade === "fair").length, cls: "text-amber-700" },
    { id: "warn", label: "Cần nhắc nhở (dưới 80)", n: rows.filter((r) => r.grade === "warn").length, cls: "text-red-700" },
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

function EmpTable({ rows, showDept = true }: { rows: ScoreRow[]; showDept?: boolean }) {
  if (!rows.length) return <Empty className="border"><EmptyHeader><EmptyTitle>Không có nhân viên phù hợp</EmptyTitle><EmptyDescription>Thử đổi bộ lọc hoặc từ khóa tìm.</EmptyDescription></EmptyHeader></Empty>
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
            <TableRow key={r.emp.id} className="cursor-pointer" onClick={() => open(r.emp.id)}>
              <TableCell>
                <div className="font-medium">{r.emp.name} {!r.emp.active && <Badge variant="outline">Đã nghỉ</Badge>}</div>
                <div className="text-muted-foreground text-xs">{r.emp.id} · {r.emp.title}</div>
              </TableCell>
              {showDept && <TableCell>{deptName(r.emp.deptId)}</TableCell>}
              <TableCell className="text-right tabular-nums">{r.count || ""}</TableCell>
              <TableCell className="text-right tabular-nums">{r.lost ? `−${fmt(r.lost)}` : ""}</TableCell>
              <TableCell className="text-right text-base font-semibold tabular-nums">{fmt(r.score)}</TableCell>
              <TableCell><GradeBadge grade={r.grade} /></TableCell>
              <TableCell className="text-right">
                {r.emp.active && <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); set({ tru: { empId: r.emp.id } }) }}>Trừ điểm</Button>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function deptSummary(rows: ScoreRow[]) {
  return depts.map((d) => {
    const list = rows.filter((r) => r.emp.deptId === d.id)
    const avg = list.length ? list.reduce((a, r) => a + r.score, 0) / list.length : 0
    return { d, n: list.length, avg: Math.round(avg * 10) / 10, good: list.filter((r) => r.grade === "good").length, fair: list.filter((r) => r.grade === "fair").length, warn: list.filter((r) => r.grade === "warn").length }
  })
}

/** Thống kê theo phòng và 5 tiêu chí bị vi phạm nhiều nhất */
function DeptStats() {
  const { s, rows } = useBoard()
  const sum = deptSummary(rows).filter((x) => x.n)
  const top = Object.values(
    s.deductions.filter((d) => monthOf(d.date) === s.month && d.status === "active" && (s.deptId === "all" || d.deptId === s.deptId))
      .reduce<Record<string, { code: string; content: string; n: number; pts: number }>>((a, d) => {
        a[d.code] ??= { code: d.code, content: d.content, n: 0, pts: 0 }; a[d.code].n++; a[d.code].pts += d.points; return a
      }, {}),
  ).sort((a, b) => b.n - a.n || b.pts - a.pts).slice(0, 5)
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader><CardTitle>Theo phòng ban</CardTitle><CardDescription>Bấm một phòng để xem danh sách nhân viên.</CardDescription></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Phòng ban</TableHead><TableHead className="text-right">Nhân viên</TableHead><TableHead className="text-right">Điểm TB</TableHead><TableHead className="text-right">Tốt</TableHead><TableHead className="text-right">Khá</TableHead><TableHead className="text-right">Cần nhắc nhở</TableHead></TableRow></TableHeader>
            <TableBody>
              {sum.map((x) => (
                <TableRow key={x.d.id} className="cursor-pointer" onClick={() => set({ deptId: x.d.id, grade: "all" })}>
                  <TableCell className="font-medium">{x.d.name}</TableCell><TableCell className="text-right">{x.n}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmt(x.avg)}</TableCell><TableCell className="text-right">{x.good}</TableCell>
                  <TableCell className="text-right">{x.fair}</TableCell><TableCell className="text-right">{x.warn}</TableCell>
                </TableRow>
              ))}
              <TableRow className="font-semibold"><TableCell>Cộng</TableCell><TableCell className="text-right">{rows.length}</TableCell><TableCell />
                <TableCell className="text-right">{sum.reduce((a, x) => a + x.good, 0)}</TableCell><TableCell className="text-right">{sum.reduce((a, x) => a + x.fair, 0)}</TableCell><TableCell className="text-right">{sum.reduce((a, x) => a + x.warn, 0)}</TableCell></TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>5 tiêu chí bị vi phạm nhiều nhất</CardTitle><CardDescription>Tháng {s.month}</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-3">
          {top.map((t, i) => (
            <div key={t.code} className="flex gap-3 text-sm">
              <span className="bg-secondary text-primary flex size-6 shrink-0 items-center justify-center rounded font-semibold">{i + 1}</span>
              <div className="min-w-0 flex-1"><div className="font-medium">{t.code}</div><div className="text-muted-foreground truncate text-xs">{t.content}</div></div>
              <div className="text-right text-xs"><div className="font-semibold">{t.n} lần</div><div className="text-muted-foreground">−{fmt(t.pts)} điểm</div></div>
            </div>
          ))}
          {!top.length && <p className="text-muted-foreground text-sm">Chưa có lượt trừ.</p>}
        </CardContent>
      </Card>
    </div>
  )
}

/** A: bảng là trung tâm */
function VariantA() {
  const { shown } = useBoard()
  return (
    <Tabs defaultValue="nv">
      <TabsList><TabsTrigger value="nv">Nhân viên</TabsTrigger><TabsTrigger value="phong">Theo phòng</TabsTrigger></TabsList>
      <TabsContent value="nv" className="flex flex-col gap-3"><Filters /><EmpTable rows={shown} /></TabsContent>
      <TabsContent value="phong"><DeptStats /></TabsContent>
    </Tabs>
  )
}

/** B: danh sách bên trái, chi tiết bên phải */
function VariantB() {
  const { s, shown } = useBoard()
  const sel = shown.find((r) => r.emp.id === s.empId)?.emp.id ?? shown[0]?.emp.id
  return (
    <Tabs defaultValue="nv">
      <TabsList><TabsTrigger value="nv">Nhân viên</TabsTrigger><TabsTrigger value="phong">Theo phòng</TabsTrigger></TabsList>
      <TabsContent value="nv" className="flex flex-col gap-3">
        <Filters />
        <div className="grid items-start gap-4 lg:grid-cols-[340px_1fr]">
          <div className="bg-card max-h-[640px] overflow-y-auto rounded-md border">
            {shown.map((r) => (
              <button key={r.emp.id} type="button" onClick={() => set({ empId: r.emp.id })}
                className={`flex w-full items-center gap-3 border-b border-l-[3px] px-3 py-2.5 text-left last:border-b-0 ${r.emp.id === sel ? "border-l-[var(--evn-red)] bg-secondary" : "hover:bg-muted border-l-transparent"}`}>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{r.emp.name}</div>
                  <div className="text-muted-foreground truncate text-xs">{r.emp.id} · {deptName(r.emp.deptId)}{r.count ? ` · ${r.count} lần bị trừ` : ""}</div>
                </div>
                <div className="flex flex-col items-end gap-0.5"><span className="font-semibold tabular-nums">{fmt(r.score)}</span><GradeBadge grade={r.grade} /></div>
                <ChevronRight className="text-muted-foreground size-4" />
              </button>
            ))}
            {!shown.length && <p className="text-muted-foreground p-6 text-center text-sm">Không có nhân viên phù hợp.</p>}
          </div>
          {sel && <EmployeeDetail empId={sel} compact />}
        </div>
      </TabsContent>
      <TabsContent value="phong"><DeptStats /></TabsContent>
    </Tabs>
  )
}

/** C: lưới thẻ phòng ban ở đầu, bấm thẻ để lọc */
function VariantC() {
  const { s, shown, rows } = useBoard()
  const all = useStore()
  const count = (g: Grade | "all") => (g === "all" ? rows.length : rows.filter((r) => r.grade === g).length)
  const allRows = all.employees.filter((e) => e.active || all.deductions.some((d) => d.empId === e.id && monthOf(d.date) === all.month)).map((e) => scoreRow(all, e, all.month))
  const sum = deptSummary(allRows)
  return (
    <>
      <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        {sum.map((x) => (
          <button key={x.d.id} type="button" onClick={() => set({ deptId: s.deptId === x.d.id ? "all" : x.d.id, grade: "all" })}
            className={`bg-card rounded-md border border-t-[3px] p-3 text-left ${s.deptId === x.d.id ? "border-t-[var(--evn-red)] ring-primary/25 ring-2" : "border-t-primary hover:shadow-sm"}`}>
            <div className="text-primary line-clamp-2 min-h-9 text-xs font-semibold uppercase">{x.d.name}</div>
            <div className="mt-1 text-2xl font-bold tabular-nums">{fmt(x.avg)}</div>
            <div className="text-muted-foreground text-xs">điểm TB · {x.n} người</div>
            <div className="mt-2 flex flex-wrap gap-x-2 text-xs"><span className="text-green-700">{x.good} Tốt</span><span className="text-amber-700">{x.fair} Khá</span><span className="text-red-700">{x.warn} Nhắc nhở</span></div>
          </button>
        ))}
      </div>
      <Tabs defaultValue="nv">
        <TabsList><TabsTrigger value="nv">Nhân viên{s.deptId !== "all" && ` · ${deptName(s.deptId)}`}</TabsTrigger><TabsTrigger value="phong">Theo phòng</TabsTrigger></TabsList>
        <TabsContent value="nv" className="flex flex-col gap-3">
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
        </TabsContent>
        <TabsContent value="phong"><DeptStats /></TabsContent>
      </Tabs>
    </>
  )
}

export function BangDiem({ variant }: ScreenProps) {
  return (
    <>
      <Header />
      {variant.id !== "c" && <Stats />}
      {variant.id === "a" ? <VariantA /> : variant.id === "b" ? <VariantB /> : <VariantC />}
    </>
  )
}
