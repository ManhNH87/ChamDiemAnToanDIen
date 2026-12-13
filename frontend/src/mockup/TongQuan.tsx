import { useState, useSyncExternalStore } from "react"
import { AlertTriangle, Building2, Eye, Factory, UserRound } from "lucide-react"
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { go, type ScreenProps } from "@/shell/types"
import { avg, collective, crit, CURRENT, DEDS, deptEmps, deptOf, DEPTS, empOf, EMPS, fmt, grade, gradeLabel, LINH_VUC, linhVuc, MONTHS, score, type Grade } from "./data"

// ---- Trạng thái chung của bản mẫu: vai trò đang xem, tháng, bộ lọc mở sang bảng điểm ----
export type Role = "bgd" | "ql" | "nv"
type MState = { role: Role; month: string; filter?: { dept?: number; kind: "atd" | "htnv"; grade: Grade } }
let ms: MState = { role: "bgd", month: CURRENT }
const subs = new Set<() => void>()
export const useM = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ms)
export const setM = (p: Partial<MState>) => { ms = { ...ms, ...p }; subs.forEach((f) => f()) }
export const ROLE_LABEL: Record<Role, string> = { bgd: "Ban giám đốc (xem toàn Công ty)", ql: "Quản lý Phân xưởng Vận hành (QL01)", nv: "Nhân viên NV001" }

// Màu theo loại điểm (đã kiểm tra phân biệt được với người mù màu)
export const C_ATD = "#013BCD", C_HTNV = "#d4590f"
const cfg2: ChartConfig = { atd: { label: "Điểm ATĐ", color: C_ATD }, htnv: { label: "Điểm HTNV", color: C_HTNV } }
const tone: Record<Grade, string> = { good: "bg-green-100 text-green-800", fair: "bg-amber-100 text-amber-900", warn: "bg-red-100 text-red-800" }
export const GradeBadge = ({ s }: { s: number }) => <Badge className={tone[grade(s)]}>{gradeLabel[grade(s)]}</Badge>
const chrono = [...MONTHS].reverse()
const short = (m: string) => m.slice(0, 2) + "/" + m.slice(5)

function Tile({ label, value, sub, onClick, accent }: { label: string; value: string; sub?: React.ReactNode; onClick?: () => void; accent?: string }) {
  const Comp = onClick ? "button" : "div"
  return (
    <Comp type={onClick ? "button" : undefined} onClick={onClick}
      className={`bg-card rounded-lg border p-3 text-left ${onClick ? "hover:border-primary hover:bg-muted/40 cursor-pointer" : ""}`}>
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className={`text-2xl font-semibold tabular-nums ${accent ?? ""}`}>{value}</div>
      {sub && <div className="text-muted-foreground mt-0.5 text-xs">{sub}</div>}
    </Comp>
  )
}

function Trend({ data, title, desc }: { data: { m: string; atd: number; htnv: number }[]; title: string; desc?: string }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{title}</CardTitle>{desc && <CardDescription>{desc}</CardDescription>}</CardHeader>
      <CardContent>
        <ChartContainer config={cfg2} className="h-56 w-full">
          <LineChart data={data} margin={{ left: 0, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} strokeOpacity={0.4} />
            <XAxis dataKey="m" tickLine={false} axisLine={false} tickFormatter={short} fontSize={11} />
            <YAxis tickLine={false} axisLine={false} width={32} fontSize={11} domain={["auto", 100]} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Line isAnimationActive={false} dataKey="atd" stroke="var(--color-atd)" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            <Line isAnimationActive={false} dataKey="htnv" stroke="var(--color-htnv)" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} strokeDasharray="5 3" />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

/** Số lượt trừ theo lĩnh vực A–K (một loại số liệu: một màu) */
function ByField({ list, title }: { list: typeof DEDS; title: string }) {
  const data = LINH_VUC.map((lv) => ({ lv: lv.slice(0, 1), ten: lv, n: list.filter((d) => linhVuc(crit(d.ma)) === lv.slice(0, 1)).length }))
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{title}</CardTitle><CardDescription>Số lượt trừ cá nhân theo lĩnh vực A–K</CardDescription></CardHeader>
      <CardContent>
        <ChartContainer config={{ n: { label: "Số lượt", color: C_ATD } }} className="h-56 w-full">
          <BarChart data={data} margin={{ left: 0, right: 8, top: 16 }}>
            <CartesianGrid vertical={false} strokeOpacity={0.4} />
            <XAxis dataKey="lv" tickLine={false} axisLine={false} fontSize={11} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} fontSize={11} />
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => (p?.[0]?.payload as { ten: string })?.ten} />} />
            <Bar isAnimationActive={false} dataKey="n" fill="var(--color-n)" radius={[4, 4, 0, 0]} label={{ position: "top", fontSize: 11, fill: "#1f2937" }} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

const kindLabel = { "ca-nhan": "Cá nhân", "lien-doi-truong": "Liên đới Trưởng đơn vị", "lien-doi-tap-the": "Liên đới Tập thể" }
function DedTable({ list, showEmp = true, max = 8 }: { list: typeof DEDS; showEmp?: boolean; max?: number }) {
  if (!list.length) return <p className="text-muted-foreground py-6 text-center text-sm">Không có lượt trừ.</p>
  return (
    <Table>
      <TableHeader><TableRow><TableHead className="w-24">Ngày</TableHead>{showEmp && <TableHead>Người / Đơn vị</TableHead>}<TableHead>Tiêu chí</TableHead><TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead><TableHead>Loại</TableHead></TableRow></TableHeader>
      <TableBody>
        {list.slice(0, max).map((d) => {
          const c = crit(d.ma)
          return (
            <TableRow key={d.id} className={d.status === "cancelled" ? "text-muted-foreground line-through" : ""}>
              <TableCell className="tabular-nums">{d.date}</TableCell>
              {showEmp && <TableCell>{d.emp ? empOf(d.emp).name : `Tập thể ${deptOf(d.dept).name}`}</TableCell>}
              <TableCell className="max-w-md whitespace-normal"><span className="font-medium">{d.ma}</span> · {c.hanh_vi_vi_pham.length > 90 ? c.hanh_vi_vi_pham.slice(0, 90) + "…" : c.hanh_vi_vi_pham}
                {d.bienBan && <div className="text-muted-foreground text-xs">Biên bản: {d.bienBan}</div>}
                {d.catHtnv && <div className="text-xs text-red-700">Cắt HTNV {d.catHtnv} tháng tiếp theo</div>}
                {d.of && <div className="text-muted-foreground text-xs">Do lỗi của {empOf(d.of).name} ({d.of})</div>}
              </TableCell>
              <TableCell className="text-right tabular-nums">{d.atd ? `−${fmt(d.atd)}` : "0"}</TableCell>
              <TableCell className="text-right tabular-nums">{d.htnv ? `−${fmt(d.htnv)}` : "0"}</TableCell>
              <TableCell><div className="flex flex-wrap gap-1"><Badge variant={d.kind === "ca-nhan" ? "secondary" : "outline"}>{kindLabel[d.kind]}</Badge>{d.kpi && <Badge className="bg-red-100 text-red-800">KPI Công ty</Badge>}</div></TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

// ================= Cá nhân =================
function CaNhan() {
  const { role, month } = useM()
  const choices = role === "nv" ? [empOf("NV001")] : role === "ql" ? deptEmps(1) : EMPS
  const [code, setCode] = useState("NV001")
  const e = empOf(choices.some((c) => c.code === code) ? code : choices[0].code)
  const s = score(e.code, month)
  const mine = DEDS.filter((d) => d.emp === e.code && d.month === month && d.kind !== "lien-doi-tap-the")
  const year = DEDS.filter((d) => d.emp === e.code && d.kind === "ca-nhan" && d.status === "active")
  return (
    <div className="flex flex-col gap-4">
      {role !== "nv" && (
        <div className="flex items-center gap-2"><span className="text-muted-foreground text-sm">Nhân viên</span>
          <NativeSelect value={e.code} onChange={(x) => setCode(x.target.value)}>{choices.map((c) => <NativeSelectOption key={c.code} value={c.code}>{c.code} · {c.name} · {deptOf(c.dept).name}</NativeSelectOption>)}</NativeSelect>
        </div>
      )}
      {s.cut && <Alert className="border-red-300"><AlertTriangle /><AlertDescription>Đang cắt HTNV: điểm HTNV tháng {month} ghi 0 do lỗi I.02 ở tháng trước.</AlertDescription></Alert>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label={`Điểm ATĐ tháng ${month}`} value={fmt(s.atd)} sub={<GradeBadge s={s.atd} />} accent="text-[#013BCD]" />
        <Tile label={`Điểm HTNV tháng ${month}`} value={fmt(s.htnv)} sub={s.cut ? <Badge className="bg-red-100 text-red-800">Đang cắt HTNV</Badge> : <GradeBadge s={s.htnv} />} accent="text-[#b54b0c]" />
        <Tile label="Số lượt bị trừ" value={String(s.count)} sub={`${e.name} · ${deptOf(e.dept).name}`} />
        <Tile label="Lượt chờ trả lời phản hồi" value={String(mine.filter((d) => d.feedback === "wait").length)} sub="Phản hồi đã gửi, quản lý chưa trả lời" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Trend title="Điểm 12 tháng" desc="Đường liền: ATĐ · đường gạch: HTNV" data={chrono.map((m) => { const x = score(e.code, m); return { m, atd: x.atd, htnv: x.htnv } })} />
        <ByField list={year} title="Lỗi theo lĩnh vực (12 tháng)" />
      </div>
      <Card><CardHeader><CardTitle className="text-base">Lượt trừ tháng {month}</CardTitle></CardHeader><CardContent><DedTable list={mine} showEmp={false} /></CardContent></Card>
    </div>
  )
}

// ================= Phòng =================
function Phong() {
  const { role, month } = useM()
  const options = role === "ql" ? [DEPTS[0]] : DEPTS
  const [dept, setDept] = useState(options[0].id)
  const d = deptOf(dept)
  const people = deptEmps(dept)
  const sc = people.map((e) => ({ e, ...score(e.code, month) }))
  const col = collective(dept, month)
  const list = DEDS.filter((x) => x.dept === dept && x.month === month)
  const count = (k: "atd" | "htnv", g: Grade) => sc.filter((x) => grade(x[k]) === g).length
  const open = (k: "atd" | "htnv", g: Grade) => { setM({ filter: { dept, kind: k, grade: g } }); go("bang-diem") }
  const top = Object.entries(list.filter((x) => x.kind === "ca-nhan" && x.status === "active").reduce<Record<string, number>>((a, x) => ({ ...a, [x.ma]: (a[x.ma] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const worst = [...sc].sort((a, b) => a.atd + a.htnv - (b.atd + b.htnv)).slice(0, 5)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground text-sm">Phòng</span>
        <NativeSelect value={dept} onChange={(x) => setDept(Number(x.target.value))}>{options.map((o) => <NativeSelectOption key={o.id} value={o.id}>{o.name}</NativeSelectOption>)}</NativeSelect>
        <span className="text-muted-foreground text-sm">Trưởng đơn vị: {d.head ? `${empOf(d.head).name} (${d.head})` : <Badge className="bg-amber-100 text-amber-900">Chưa chọn</Badge>}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile label="Số nhân viên" value={String(people.length)} />
        <Tile label="Điểm TB ATĐ" value={fmt(avg(sc.map((x) => x.atd)))} accent="text-[#013BCD]" />
        <Tile label="Điểm TB HTNV" value={fmt(avg(sc.map((x) => x.htnv)))} accent="text-[#b54b0c]" />
        <Tile label="Điểm Tập thể ATĐ" value={fmt(col.atd)} sub={<GradeBadge s={col.atd} />} />
        <Tile label="Điểm Tập thể HTNV" value={fmt(col.htnv)} sub={`${col.count} lượt liên đới`} />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Xếp loại tháng {month}</CardTitle><CardDescription>Bấm một số để mở bảng điểm lọc đúng những người đó</CardDescription></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {(["atd", "htnv"] as const).map((k) => (
            <div key={k} className="flex flex-col gap-2">
              <div className="text-sm font-medium">{k === "atd" ? "Theo điểm ATĐ" : "Theo điểm HTNV"}</div>
              <div className="grid grid-cols-3 gap-2">
                {(["good", "fair", "warn"] as const).map((g) => (
                  <Tile key={g} label={gradeLabel[g]} value={String(count(k, g))} onClick={() => open(k, g)} accent={g === "good" ? "text-green-700" : g === "fair" ? "text-amber-700" : "text-red-700"} />
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Trend title="Điểm trung bình phòng 12 tháng" desc="Đường liền: ATĐ · đường gạch: HTNV" data={chrono.map((m) => ({ m, atd: avg(people.map((e) => score(e.code, m).atd)), htnv: avg(people.map((e) => score(e.code, m).htnv)) }))} />
        <Trend title="Điểm Tập thể 12 tháng" desc="Bị trừ khi có lỗi liên đới" data={chrono.map((m) => ({ m, ...collective(dept, m) }))} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">5 tiêu chí vi phạm nhiều nhất</CardTitle></CardHeader><CardContent>
          <Table><TableBody>{top.map(([ma, n]) => <TableRow key={ma}><TableCell className="whitespace-normal"><b>{ma}</b> · {crit(ma).hanh_vi_vi_pham.slice(0, 80)}</TableCell><TableCell className="text-right tabular-nums">{n} lượt</TableCell></TableRow>)}</TableBody></Table>
          {!top.length && <p className="text-muted-foreground text-sm">Không có.</p>}
        </CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">5 người bị trừ nhiều nhất</CardTitle></CardHeader><CardContent>
          <Table><TableHeader><TableRow><TableHead>Nhân viên</TableHead><TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead></TableRow></TableHeader>
            <TableBody>{worst.map((x) => <TableRow key={x.e.code}><TableCell>{x.e.name} <span className="text-muted-foreground text-xs">{x.e.code}</span></TableCell><TableCell className="text-right tabular-nums">{fmt(x.atd)}</TableCell><TableCell className="text-right tabular-nums">{x.cut ? "0 (cắt)" : fmt(x.htnv)}</TableCell></TableRow>)}</TableBody></Table>
        </CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle className="text-base">Lượt trừ liên đới tháng {month}</CardTitle></CardHeader><CardContent><DedTable list={list.filter((x) => x.kind !== "ca-nhan")} /></CardContent></Card>
    </div>
  )
}

// ================= Công ty =================
function CongTy() {
  const { month } = useM()
  const list = DEDS.filter((d) => d.month === month)
  const active = list.filter((d) => d.status === "active" && d.kind === "ca-nhan")
  const all = EMPS.map((e) => ({ e, ...score(e.code, month) }))
  const kpi = list.filter((d) => d.kpi)
  const depts = DEPTS.map((d) => { const sc = deptEmps(d.id).map((e) => score(e.code, month)); const c = collective(d.id, month); return { name: d.name.replace("Phân xưởng", "PX").replace("Phòng ", "P. "), id: d.id, atd: avg(sc.map((x) => x.atd)), htnv: avg(sc.map((x) => x.htnv)), tatd: c.atd, thtnv: c.htnv, n: active.filter((x) => x.dept === d.id).length, warn: sc.filter((x) => grade(x.atd) === "warn").length } })
  const top = Object.entries(active.reduce<Record<string, number>>((a, x) => ({ ...a, [x.ma]: (a[x.ma] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 10)
  const g = (k: "atd" | "htnv", gr: Grade) => all.filter((x) => grade(x[k]) === gr).length
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile label="Tổng lượt trừ cá nhân" value={String(active.length)} sub={`${list.filter((d) => d.kind !== "ca-nhan" && d.status === "active").length} lượt liên đới`} />
        <Tile label="Tổng điểm trừ ATĐ" value={fmt(active.reduce((s, d) => s + d.atd, 0))} accent="text-[#013BCD]" />
        <Tile label="Tổng điểm trừ HTNV" value={fmt(active.reduce((s, d) => s + d.htnv, 0))} accent="text-[#b54b0c]" />
        <Tile label="Ghi nhận KPI Công ty" value={String(kpi.length)} sub="Vụ việc tháng này" accent={kpi.length ? "text-red-700" : ""} />
        <Tile label="Cần nhắc nhở (ATĐ)" value={String(g("atd", "warn"))} sub={`Tốt ${g("atd", "good")} · Khá ${g("atd", "fair")}`} onClick={() => { setM({ filter: { kind: "atd", grade: "warn" } }); go("bang-diem") }} />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">So sánh các phòng tháng {month}</CardTitle><CardDescription>Điểm trung bình nhân viên của mỗi phòng</CardDescription></CardHeader>
        <CardContent>
          <ChartContainer config={cfg2} className="h-64 w-full">
            <BarChart data={depts} margin={{ left: 0, right: 8, top: 16 }} barGap={2}>
              <CartesianGrid vertical={false} strokeOpacity={0.4} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} interval={0} />
              <YAxis tickLine={false} axisLine={false} width={32} fontSize={11} domain={[0, 100]} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar isAnimationActive={false} dataKey="atd" fill="var(--color-atd)" radius={[4, 4, 0, 0]} />
              <Bar isAnimationActive={false} dataKey="htnv" fill="var(--color-htnv)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
          <Table className="mt-2">
            <TableHeader><TableRow><TableHead>Phòng</TableHead><TableHead className="text-right">TB ATĐ</TableHead><TableHead className="text-right">TB HTNV</TableHead><TableHead className="text-right">Tập thể ATĐ</TableHead><TableHead className="text-right">Tập thể HTNV</TableHead><TableHead className="text-right">Số lượt</TableHead><TableHead className="text-right">Cần nhắc nhở</TableHead></TableRow></TableHeader>
            <TableBody>{depts.map((d) => (
              <TableRow key={d.id}><TableCell>{deptOf(d.id).name}</TableCell><TableCell className="text-right tabular-nums">{fmt(d.atd)}</TableCell><TableCell className="text-right tabular-nums">{fmt(d.htnv)}</TableCell><TableCell className="text-right tabular-nums">{fmt(d.tatd)}</TableCell><TableCell className="text-right tabular-nums">{fmt(d.thtnv)}</TableCell><TableCell className="text-right tabular-nums">{d.n}</TableCell>
                <TableCell className="text-right"><button type="button" className="text-primary font-semibold tabular-nums underline-offset-2 hover:underline" onClick={() => { setM({ filter: { dept: d.id, kind: "atd", grade: "warn" } }); go("bang-diem") }}>{d.warn}</button></TableCell></TableRow>
            ))}</TableBody>
          </Table>
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Trend title="Điểm trung bình toàn Công ty 12 tháng" desc="Đường liền: ATĐ · đường gạch: HTNV" data={chrono.map((m) => ({ m, atd: avg(EMPS.map((e) => score(e.code, m).atd)), htnv: avg(EMPS.map((e) => score(e.code, m).htnv)) }))} />
        <ByField list={active} title={`Lỗi theo lĩnh vực tháng ${month}`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">10 tiêu chí vi phạm nhiều nhất</CardTitle></CardHeader><CardContent>
          <Table><TableBody>{top.map(([ma, n]) => <TableRow key={ma}><TableCell className="whitespace-normal"><b>{ma}</b> · {crit(ma).hanh_vi_vi_pham.slice(0, 70)}</TableCell><TableCell className="text-right tabular-nums">{n}</TableCell></TableRow>)}</TableBody></Table>
        </CardContent></Card>
        <Card className="border-red-200"><CardHeader><CardTitle className="text-base">Vụ việc ghi nhận KPI Công ty</CardTitle><CardDescription>Lỗi có phạm vi Công ty (tai nạn, sự cố, cháy nổ…)</CardDescription></CardHeader><CardContent><DedTable list={kpi} /></CardContent></Card>
      </div>
    </div>
  )
}

export function TongQuan(_: ScreenProps) {
  const { role, month } = useM()
  const tabs = role === "nv" ? ["cn"] : role === "ql" ? ["cn", "pb"] : ["cn", "pb", "ct"]
  return (
    <>
      <Alert className="border-dashed"><Eye /><AlertDescription className="flex flex-wrap items-center gap-2">
        Bản mẫu, dữ liệu giả định (bộ tiêu chí là bộ thật). Xem như:
        <NativeSelect value={role} onChange={(e) => setM({ role: e.target.value as Role })}>{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <NativeSelectOption key={r} value={r}>{ROLE_LABEL[r]}</NativeSelectOption>)}</NativeSelect>
      </AlertDescription></Alert>
      <div className="flex flex-wrap items-end gap-3">
        <h2 className="font-heading text-primary mr-auto text-xl font-bold">Tổng quan tháng {month}</h2>
        <NativeSelect value={month} onChange={(e) => setM({ month: e.target.value })}>{MONTHS.map((m) => <NativeSelectOption key={m} value={m}>Tháng {m}</NativeSelectOption>)}</NativeSelect>
      </div>
      <Tabs key={role} defaultValue={tabs[tabs.length - 1]}>
        <TabsList>
          <TabsTrigger value="cn"><UserRound /> Cá nhân</TabsTrigger>
          {tabs.includes("pb") && <TabsTrigger value="pb"><Factory /> Phòng</TabsTrigger>}
          {tabs.includes("ct") && <TabsTrigger value="ct"><Building2 /> Công ty</TabsTrigger>}
        </TabsList>
        <TabsContent value="cn"><CaNhan /></TabsContent>
        {tabs.includes("pb") && <TabsContent value="pb"><Phong /></TabsContent>}
        {tabs.includes("ct") && <TabsContent value="ct"><CongTy /></TabsContent>}
      </Tabs>
    </>
  )
}

