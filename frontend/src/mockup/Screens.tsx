import { useMemo, useState, useSyncExternalStore } from "react"
import { AlertTriangle, Download, Info, Search, Upload, X } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import type { ScreenProps } from "@/shell/types"
import { CATALOG, collective, crit, DEDS, deptEmps, deptOf, DEPTS, DOI_TUONG, empOf, EMPS, fmt, grade, gradeLabel, LINH_VUC, RIENG, score, SETTINGS, type Crit, type Rule } from "./data"
import { GradeBadge, setM, useM } from "./TongQuan"

// ---- Hộp thoại Trừ điểm mở được từ mọi màn hình ----
let openFor: string | null = null
const subs = new Set<() => void>()
const useOpen = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => openFor)
export const openTruDiem = (emp = "") => { openFor = emp; subs.forEach((f) => f()) }
const closeTruDiem = () => { openFor = null; subs.forEach((f) => f()) }

const LD_LABEL = { MANDATORY: "Bắt buộc", OPTIONAL: "Tùy chọn", NONE: "Không" }
const RULE_LABEL: Record<Rule, string> = { STANDARD: "Thông thường", PROGRESSIVE_STEP_1: "Lũy tiến – lần 1", PROGRESSIVE_STEP_2: "Lũy tiến – lần 2", PROGRESSIVE_STEP_3: "Lũy tiến – lần 3", SUSPEND_HTNV_3_6_MONTHS: "Cắt HTNV 3–6 tháng", CUSTOM_SCORE_10_100: "Điểm tùy chỉnh 10–100" }
const SCOPE_LABEL = { CA_NHAN: "Cá nhân", DON_VI: "Đơn vị", CONG_TY: "Công ty" }
const group = (ma: string) => ma.split(".").slice(0, -1).join(".")
const stepOf = (c: Crit) => Number(c.xu_ly_dac_biet.rule_code.match(/STEP_(\d)/)?.[1] ?? 0)
const neg = (n: number) => (n ? `−${fmt(n)}` : "0")
const half = (n: number) => Math.round(n * SETTINGS.lienDoi) / 100

export function TruDiemDialog() {
  const openEmp = useOpen()
  const { month } = useM()
  const [emp, setEmp] = useState("NV003")
  const [ma, setMa] = useState("A.II.06.1")
  const [kept, setKept] = useState(false)
  const [months, setMonths] = useState(3)
  const [custom, setCustom] = useState("")
  const [bb, setBb] = useState(""); const [bbText, setBbText] = useState("")
  const [unit, setUnit] = useState(2)
  const [optHead, setOptHead] = useState(false); const [optCol, setOptCol] = useState(false)
  const [tried, setTried] = useState(false)
  const [lastOpen, setLastOpen] = useState<string | null>(null)
  if (openEmp !== lastOpen) { setLastOpen(openEmp); if (openEmp) setEmp(openEmp); setTried(false) }

  const picked = crit(ma)
  // Lũy tiến: đã có bước trước của cùng lỗi trong tháng thì tự chuyển sang bước tiếp theo
  const done = DEDS.filter((d) => d.emp === emp && d.month === month && d.status === "active" && d.kind === "ca-nhan" && group(d.ma) === group(ma) && stepOf(crit(d.ma)) > 0)
  const maxStep = Math.max(0, ...done.map((d) => stepOf(crit(d.ma))))
  const steps = CATALOG.filter((c) => group(c.ma_tieu_chi) === group(ma) && stepOf(c) > 0)
  const next = steps.find((c) => stepOf(c) === maxStep + 1) ?? steps.find((c) => stepOf(c) === maxStep)
  const top = next && stepOf(next) === maxStep
  const autoStep = stepOf(picked) > 0 && stepOf(picked) <= maxStep && next && next.ma_tieu_chi !== picked.ma_tieu_chi && !kept
  const c = autoStep ? next! : picked
  const onlyUnit = c.pham_vi_ap_dung.length === 1 && c.pham_vi_ap_dung[0] === "DON_VI"
  const isCustom = c.xu_ly_dac_biet.rule_code === "CUSTOM_SCORE_10_100"
  const n = Number(custom)
  const customErr = isCustom && (!custom || n < 10 || n > 100) ? "Nhập điểm từ 10 đến 100." : ""
  const bbErr = isCustom && (!bb.trim() || !bbText.trim()) ? "Phải ghi số biên bản và nội dung." : ""
  const atd = isCustom ? (n || 0) : onlyUnit ? 50 : c.diem_tru_atd
  const htnv = isCustom ? (n || 0) : onlyUnit ? 50 : c.diem_tru_htnv
  const e = empOf(emp)
  const dept = onlyUnit ? deptOf(unit) : deptOf(e.dept)
  const head = dept.head
  const ld = c.muc_do_lien_doi
  const headAllowed = !ld.mo_ta.startsWith("Ghi nhận điểm thi đua")
  const useHead = !onlyUnit && head && head !== emp && headAllowed && (ld.mode === "MANDATORY" || (ld.mode === "OPTIONAL" && optHead))
  const useCol = !onlyUnit && (ld.mode === "MANDATORY" || (ld.mode === "OPTIONAL" && optCol))
  const kpi = c.pham_vi_ap_dung.includes("CONG_TY")
  const submit = () => {
    setTried(true)
    if (customErr || bbErr) return
    toast.success("Bản mẫu: lượt trừ chưa được lưu thật.")
    closeTruDiem()
  }
  return (
    <Dialog open={openEmp !== null} onOpenChange={(o) => !o && closeTruDiem()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Trừ điểm</DialogTitle><DialogDescription>Tháng {month}. Một lỗi trừ cả điểm ATĐ và điểm HTNV theo bộ tiêu chí.</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          {!onlyUnit && <label className="grid gap-1 text-sm">Người vi phạm
            <NativeSelect value={emp} onChange={(x) => setEmp(x.target.value)} className="w-full">{EMPS.map((x) => <NativeSelectOption key={x.code} value={x.code}>{x.code} · {x.name} · {deptOf(x.dept).name}</NativeSelectOption>)}</NativeSelect>
          </label>}
          <label className="grid gap-1 text-sm">Tiêu chí (gõ mã hoặc chọn theo lĩnh vực)
            <NativeSelect value={ma} onChange={(x) => { setMa(x.target.value); setKept(false); setOptHead(false); setOptCol(false) }} className="w-full">
              {LINH_VUC.map((lv) => <NativeSelectOptGroup key={lv} label={lv}>{CATALOG.filter((x) => x.nhom_linh_vuc === lv).map((x) => <NativeSelectOption key={x.ma_tieu_chi} value={x.ma_tieu_chi}>{x.ma_tieu_chi} · {x.hanh_vi_vi_pham.slice(0, 80)}</NativeSelectOption>)}</NativeSelectOptGroup>)}
              <NativeSelectOptGroup label={`Tiêu chí riêng – ${RIENG[0].rieng}`}>{RIENG.map((x) => <NativeSelectOption key={x.ma_tieu_chi} value={x.ma_tieu_chi}>{x.ma_tieu_chi} · {x.hanh_vi_vi_pham}</NativeSelectOption>)}</NativeSelectOptGroup>
            </NativeSelect>
          </label>
          {autoStep && <Alert className="border-amber-300 bg-amber-50"><Info /><AlertDescription>
            {e.name} đã bị trừ {done.map((d) => d.ma).join(", ")} trong tháng này. {top ? <>Đã ở mức cao nhất, ứng dụng áp lại <b>{next!.ma_tieu_chi}</b> (lần {stepOf(next!)}).</> : <>Ứng dụng tự chuyển sang <b>{next!.ma_tieu_chi}</b> (lần {stepOf(next!)}).</>}
            <Button size="xs" variant="outline" className="ml-2" onClick={() => setKept(true)}>Vẫn tính như lần {stepOf(picked)}</Button>
          </AlertDescription></Alert>}
          <Card className="gap-2 py-3"><CardContent className="grid gap-2 px-4 text-sm">
            <div><b>{c.ma_tieu_chi}</b> · {c.hanh_vi_vi_pham}</div>
            <div className="flex flex-wrap gap-1.5">
              {c.pham_vi_ap_dung.map((s) => <Badge key={s} variant="outline">{SCOPE_LABEL[s]}</Badge>)}
              <Badge variant="outline">Liên đới: {LD_LABEL[ld.mode]}</Badge>
              {c.xu_ly_dac_biet.rule_code !== "STANDARD" && <Badge className="bg-amber-100 text-amber-900">{RULE_LABEL[c.xu_ly_dac_biet.rule_code]}</Badge>}
            </div>
            {c.ghi_chu_ky_thuat && <div className="text-muted-foreground text-xs">{c.ghi_chu_ky_thuat}</div>}
          </CardContent></Card>

          {isCustom && <div className="grid gap-2 rounded-md border p-3">
            <label className="grid gap-1 text-sm">Điểm trừ (10–100, áp cho cả ATĐ và HTNV)<Input type="number" min={10} max={100} value={custom} onChange={(x) => setCustom(x.target.value)} aria-invalid={tried && !!customErr} className="w-32" /></label>
            {tried && customErr && <p className="text-destructive text-xs">{customErr}</p>}
            <label className="grid gap-1 text-sm">Số biên bản<Input value={bb} onChange={(x) => setBb(x.target.value)} placeholder="Ví dụ: BB-01/2026" aria-invalid={tried && !bb.trim()} /></label>
            <label className="grid gap-1 text-sm">Nội dung biên bản<Textarea value={bbText} onChange={(x) => setBbText(x.target.value)} rows={2} aria-invalid={tried && !bbText.trim()} /></label>
            {tried && bbErr && <p className="text-destructive text-xs">{bbErr}</p>}
          </div>}
          {c.xu_ly_dac_biet.rule_code === "SUSPEND_HTNV_3_6_MONTHS" && <div className="grid gap-1 rounded-md border border-red-200 p-3 text-sm">
            Cắt điểm HTNV trong
            <NativeSelect value={months} onChange={(x) => setMonths(Number(x.target.value))}>{[3, 4, 5, 6].map((k) => <NativeSelectOption key={k} value={k}>{k} tháng tiếp theo</NativeSelectOption>)}</NativeSelect>
            <span className="text-muted-foreground text-xs">Tháng này trừ 100 điểm HTNV; {months} tháng sau ghi điểm HTNV là 0, nhãn "Đang cắt HTNV".</span>
          </div>}
          {onlyUnit && <label className="grid gap-1 text-sm">Đơn vị vi phạm
            <NativeSelect value={unit} onChange={(x) => setUnit(Number(x.target.value))}>{DEPTS.map((d) => <NativeSelectOption key={d.id} value={d.id}>{d.name}</NativeSelectOption>)}</NativeSelect>
            {head ? <span className="text-muted-foreground text-xs">Trừ trực tiếp Trưởng đơn vị {empOf(head).name} ({head}).</span> : <span className="text-xs text-red-700">Phòng này chưa chọn Trưởng đơn vị, không lưu được.</span>}
          </label>}

          <Table><TableHeader><TableRow><TableHead>Bị trừ</TableHead><TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead></TableRow></TableHeader>
            <TableBody>
              <TableRow><TableCell>{onlyUnit ? (head ? `${empOf(head).name} (Trưởng đơn vị)` : "—") : `${e.name} (cá nhân)`}</TableCell><TableCell className="text-right tabular-nums">{neg(atd)}</TableCell><TableCell className="text-right tabular-nums">{neg(htnv)}{c.xu_ly_dac_biet.rule_code === "SUSPEND_HTNV_3_6_MONTHS" && ` + cắt ${months} tháng`}</TableCell></TableRow>
              {useHead && <TableRow><TableCell>{empOf(head!).name} (liên đới Trưởng đơn vị {SETTINGS.lienDoi}%)</TableCell><TableCell className="text-right tabular-nums">{neg(half(atd))}</TableCell><TableCell className="text-right tabular-nums">{neg(half(htnv))}</TableCell></TableRow>}
              {useCol && <TableRow><TableCell>Tập thể {dept.name} (liên đới {SETTINGS.lienDoi}%)</TableCell><TableCell className="text-right tabular-nums">{neg(half(atd))}</TableCell><TableCell className="text-right tabular-nums">{neg(half(htnv))}</TableCell></TableRow>}
            </TableBody></Table>

          {!onlyUnit && ld.mode === "OPTIONAL" && <div className="grid gap-2 rounded-md border p-3 text-sm">
            <div className="font-medium">Liên đới tùy chọn: {ld.mo_ta}</div>
            {headAllowed && head && head !== emp && <label className="flex items-center gap-2"><Checkbox checked={optHead} onCheckedChange={(v) => setOptHead(!!v)} /> Trừ Trưởng đơn vị {empOf(head).name} {SETTINGS.lienDoi}%</label>}
            <label className="flex items-center gap-2"><Checkbox checked={optCol} onCheckedChange={(v) => setOptCol(!!v)} /> Trừ Tập thể {dept.name} {SETTINGS.lienDoi}%</label>
          </div>}
          {!onlyUnit && ld.mode === "MANDATORY" && <p className="text-muted-foreground text-xs">Liên đới bắt buộc: {ld.mo_ta}. Ứng dụng tự trừ, không bỏ chọn được.</p>}
          {!onlyUnit && ld.mode !== "NONE" && head === emp && <p className="text-muted-foreground text-xs">Người vi phạm là Trưởng đơn vị: không trừ liên đới Trưởng đơn vị lần nữa.</p>}
          {!onlyUnit && ld.mode !== "NONE" && !head && <Alert className="border-amber-300"><AlertTriangle /><AlertDescription>{dept.name} chưa chọn Trưởng đơn vị: chỉ trừ cá nhân và Tập thể. Vào Danh mục → Phòng ban để chọn.</AlertDescription></Alert>}
          {kpi && <Alert className="border-red-300 bg-red-50"><AlertTriangle /><AlertDescription>Lỗi này có phạm vi Công ty: sẽ được ghi nhận vào KPI Công ty.</AlertDescription></Alert>}
          <label className="grid gap-1 text-sm">Ghi chú<Textarea rows={2} placeholder="Ví dụ: kiểm tra hiện trường ngày…" /></label>
        </div>
        <DialogFooter><Button variant="outline" onClick={closeTruDiem}>Hủy</Button><Button onClick={submit}>Trừ điểm</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ================= Bảng điểm =================
export function BangDiemMau(_: ScreenProps) {
  const { month, filter, role } = useM()
  const [dept, setDept] = useState<number | "">(role === "ql" ? 1 : "")
  const d = filter?.dept ?? dept
  const rows = EMPS.filter((e) => (role === "ql" ? e.dept === 1 : true) && (d === "" || e.dept === d)).map((e) => ({ e, ...score(e.code, month) }))
    .filter((r) => !filter || grade(r[filter.kind]) === filter.grade)
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-heading text-primary mr-auto text-xl font-bold">Bảng điểm tháng {month}</h2>
        {role !== "ql" && <NativeSelect value={d} onChange={(x) => { setDept(x.target.value ? Number(x.target.value) : ""); setM({ filter: filter && { ...filter, dept: undefined } }) }}><NativeSelectOption value="">Tất cả phòng</NativeSelectOption>{DEPTS.map((x) => <NativeSelectOption key={x.id} value={x.id}>{x.name}</NativeSelectOption>)}</NativeSelect>}
        <Button variant="outline" onClick={() => toast.info("Minh họa: tải file Excel 3 trang Tổng hợp, Chi tiết, Tập thể.")}><Download /> Xuất Excel</Button>
        <Button onClick={() => openTruDiem()}>Trừ điểm</Button>
      </div>
      {filter && <div className="flex items-center gap-2 text-sm">Đang lọc: <Badge variant="secondary">{filter.kind === "atd" ? "Điểm ATĐ" : "Điểm HTNV"} · {gradeLabel[filter.grade]}{filter.dept ? ` · ${deptOf(filter.dept).name}` : ""}</Badge>
        <Button size="xs" variant="ghost" onClick={() => setM({ filter: undefined })}><X /> Bỏ lọc</Button></div>}
      <Card><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Mã NV</TableHead><TableHead>Họ tên</TableHead><TableHead>Phòng</TableHead><TableHead className="text-right">Số lần</TableHead><TableHead className="text-right">Điểm ATĐ</TableHead><TableHead>Xếp loại ATĐ</TableHead><TableHead className="text-right">Điểm HTNV</TableHead><TableHead>Xếp loại HTNV</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{rows.map((r) => (
            <TableRow key={r.e.code}>
              <TableCell className="tabular-nums">{r.e.code}</TableCell><TableCell>{r.e.name}{r.e.head && <span className="text-muted-foreground text-xs"> · Trưởng đơn vị</span>}</TableCell><TableCell>{deptOf(r.e.dept).name}</TableCell>
              <TableCell className="text-right tabular-nums">{r.count}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{fmt(r.atd)}</TableCell><TableCell><GradeBadge s={r.atd} /></TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{fmt(r.htnv)}</TableCell><TableCell>{r.cut ? <Badge className="bg-red-100 text-red-800">Đang cắt HTNV</Badge> : <GradeBadge s={r.htnv} />}</TableCell>
              <TableCell className="text-right"><Button size="xs" variant="outline" onClick={() => openTruDiem(r.e.code)}>Trừ điểm</Button></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
        {!rows.length && <p className="text-muted-foreground py-6 text-center text-sm">Không có nhân viên phù hợp.</p>}
      </CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">Điểm Tập thể tháng {month}</CardTitle><CardDescription>Bắt đầu 100, bị trừ khi có lỗi liên đới</CardDescription></CardHeader><CardContent>
        <Table><TableHeader><TableRow><TableHead>Phòng</TableHead><TableHead>Trưởng đơn vị</TableHead><TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead><TableHead className="text-right">Số lượt liên đới</TableHead></TableRow></TableHeader>
          <TableBody>{DEPTS.filter((x) => role !== "ql" || x.id === 1).map((x) => { const c = collective(x.id, month); return <TableRow key={x.id}><TableCell>{x.name}</TableCell><TableCell>{x.head ? empOf(x.head).name : <Badge className="bg-amber-100 text-amber-900">Chưa chọn</Badge>}</TableCell><TableCell className="text-right tabular-nums">{fmt(c.atd)}</TableCell><TableCell className="text-right tabular-nums">{fmt(c.htnv)}</TableCell><TableCell className="text-right tabular-nums">{c.count}</TableCell></TableRow> })}</TableBody></Table>
      </CardContent></Card>
    </>
  )
}

// ================= Danh mục =================
function TieuChiTable({ list }: { list: Crit[] }) {
  const [more, setMore] = useState(false)
  return (
    <>
      <Table>
        <TableHeader><TableRow><TableHead className="w-24">Mã</TableHead><TableHead>Hành vi vi phạm</TableHead><TableHead>Phạm vi</TableHead><TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead><TableHead>Liên đới</TableHead><TableHead>Xử lý đặc biệt</TableHead></TableRow></TableHeader>
        <TableBody>{list.slice(0, more ? undefined : 40).map((c) => (
          <TableRow key={c.ma_tieu_chi}>
            <TableCell className="font-medium">{c.ma_tieu_chi}</TableCell>
            <TableCell className="max-w-md whitespace-normal">{c.hanh_vi_vi_pham}<div className="text-muted-foreground text-xs">{c.doi_tuong_ap_dung} · {c.don_vi_tinh}</div></TableCell>
            <TableCell><div className="flex flex-wrap gap-1">{c.pham_vi_ap_dung.map((s) => <Badge key={s} variant="outline" className={s === "CONG_TY" ? "border-red-300 text-red-800" : ""}>{SCOPE_LABEL[s]}</Badge>)}</div></TableCell>
            <TableCell className="text-right tabular-nums">{c.diem_tru_atd}</TableCell><TableCell className="text-right tabular-nums">{c.diem_tru_htnv}</TableCell>
            <TableCell className="max-w-52 whitespace-normal"><Badge variant={c.muc_do_lien_doi.mode === "MANDATORY" ? "default" : c.muc_do_lien_doi.mode === "OPTIONAL" ? "secondary" : "outline"}>{LD_LABEL[c.muc_do_lien_doi.mode]}</Badge>
              {c.muc_do_lien_doi.mode !== "NONE" && <div className="text-muted-foreground text-xs">{c.muc_do_lien_doi.mo_ta}</div>}</TableCell>
            <TableCell>{c.xu_ly_dac_biet.rule_code === "STANDARD" ? <span className="text-muted-foreground text-xs">Không</span> : <Badge className="bg-amber-100 text-amber-900">{RULE_LABEL[c.xu_ly_dac_biet.rule_code]}</Badge>}</TableCell>
          </TableRow>
        ))}</TableBody>
      </Table>
      {list.length > 40 && !more && <Button variant="ghost" className="w-full" onClick={() => setMore(true)}>Xem tất cả {list.length} tiêu chí</Button>}
    </>
  )
}

export function DanhMucMau(_: ScreenProps) {
  const [q, setQ] = useState(""); const [lv, setLv] = useState(""); const [dt, setDt] = useState(""); const [ld, setLd] = useState(""); const [rule, setRule] = useState(""); const [scope, setScope] = useState("")
  const list = useMemo(() => CATALOG.filter((c) => (!lv || c.nhom_linh_vuc === lv) && (!dt || c.doi_tuong_ap_dung === dt) && (!ld || c.muc_do_lien_doi.mode === ld) && (!scope || c.pham_vi_ap_dung.includes(scope as "CONG_TY"))
    && (!rule || (rule === "PROGRESSIVE" ? c.xu_ly_dac_biet.rule_code.startsWith("PROGRESSIVE") : c.xu_ly_dac_biet.rule_code === rule))
    && (!q || (c.ma_tieu_chi + " " + c.hanh_vi_vi_pham).toLowerCase().includes(q.toLowerCase()))), [q, lv, dt, ld, rule, scope])
  return (
    <>
      <h2 className="font-heading text-primary text-xl font-bold">Danh mục</h2>
      <Tabs defaultValue="chung">
        <TabsList><TabsTrigger value="chung">Tiêu chí chung ({CATALOG.length})</TabsTrigger><TabsTrigger value="rieng">Tiêu chí riêng</TabsTrigger><TabsTrigger value="phong">Phòng ban</TabsTrigger><TabsTrigger value="cai-dat">Cài đặt</TabsTrigger></TabsList>
        <TabsContent value="chung" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative"><Search className="text-muted-foreground absolute top-2.5 left-2 size-4" /><Input className="w-64 pl-8" placeholder="Tìm mã hoặc hành vi…" value={q} onChange={(x) => setQ(x.target.value)} /></div>
            <NativeSelect value={lv} onChange={(x) => setLv(x.target.value)}><NativeSelectOption value="">Mọi lĩnh vực</NativeSelectOption>{LINH_VUC.map((x) => <NativeSelectOption key={x} value={x}>{x}</NativeSelectOption>)}</NativeSelect>
            <NativeSelect value={dt} onChange={(x) => setDt(x.target.value)}><NativeSelectOption value="">Mọi đối tượng</NativeSelectOption>{DOI_TUONG.map((x) => <NativeSelectOption key={x} value={x}>{x}</NativeSelectOption>)}</NativeSelect>
            <NativeSelect value={scope} onChange={(x) => setScope(x.target.value)}><NativeSelectOption value="">Mọi phạm vi</NativeSelectOption><NativeSelectOption value="CA_NHAN">Cá nhân</NativeSelectOption><NativeSelectOption value="DON_VI">Đơn vị</NativeSelectOption><NativeSelectOption value="CONG_TY">Công ty</NativeSelectOption></NativeSelect>
            <NativeSelect value={ld} onChange={(x) => setLd(x.target.value)}><NativeSelectOption value="">Mọi mức liên đới</NativeSelectOption><NativeSelectOption value="MANDATORY">Bắt buộc</NativeSelectOption><NativeSelectOption value="OPTIONAL">Tùy chọn</NativeSelectOption><NativeSelectOption value="NONE">Không</NativeSelectOption></NativeSelect>
            <NativeSelect value={rule} onChange={(x) => setRule(x.target.value)}><NativeSelectOption value="">Mọi cách xử lý</NativeSelectOption><NativeSelectOption value="STANDARD">Thông thường</NativeSelectOption><NativeSelectOption value="PROGRESSIVE">Lũy tiến</NativeSelectOption><NativeSelectOption value="SUSPEND_HTNV_3_6_MONTHS">Cắt HTNV 3–6 tháng</NativeSelectOption><NativeSelectOption value="CUSTOM_SCORE_10_100">Điểm tùy chỉnh</NativeSelectOption></NativeSelect>
            <Button variant="outline" className="ml-auto" onClick={() => toast.info("Minh họa: chọn file JSON hoặc Excel; tiêu chí trùng mã được ghi đè, không nhân đôi.")}><Upload /> Nhập danh mục</Button>
          </div>
          <p className="text-muted-foreground text-sm">Đang xem {list.length} / {CATALOG.length} tiêu chí · Phụ lục VI v2.0</p>
          <Card><CardContent><TieuChiTable list={list} /></CardContent></Card>
        </TabsContent>
        <TabsContent value="rieng" className="flex flex-col gap-3">
          <div className="flex items-center gap-2"><NativeSelect><NativeSelectOption>Phân xưởng Vận hành</NativeSelectOption></NativeSelect><Button className="ml-auto" onClick={() => toast.info("Minh họa: thêm tiêu chí riêng của phòng.")}>Thêm tiêu chí riêng</Button></div>
          <Card><CardContent><TieuChiTable list={RIENG} /></CardContent></Card>
        </TabsContent>
        <TabsContent value="phong">
          <Card><CardContent>
            <Table><TableHeader><TableRow><TableHead>Phòng ban</TableHead><TableHead className="text-right">Số nhân viên</TableHead><TableHead>Trưởng đơn vị (nhận liên đới)</TableHead></TableRow></TableHeader>
              <TableBody>{DEPTS.map((d) => <TableRow key={d.id}><TableCell>{d.name}</TableCell><TableCell className="text-right tabular-nums">{deptEmps(d.id).length}</TableCell>
                <TableCell><NativeSelect defaultValue={d.head ?? ""}><NativeSelectOption value="">— Chưa chọn —</NativeSelectOption>{deptEmps(d.id).map((e) => <NativeSelectOption key={e.code} value={e.code}>{e.code} · {e.name}</NativeSelectOption>)}</NativeSelect></TableCell></TableRow>)}</TableBody></Table>
          </CardContent></Card>
        </TabsContent>
        <TabsContent value="cai-dat">
          <Card className="max-w-lg"><CardContent className="grid gap-3 text-sm">
            <label className="grid gap-1">Điểm đầu tháng (ATĐ và HTNV)<Input type="number" defaultValue={SETTINGS.start} className="w-32" /></label>
            <label className="grid gap-1">Ngưỡng Tốt (từ)<Input type="number" defaultValue={SETTINGS.good} className="w-32" /></label>
            <label className="grid gap-1">Ngưỡng Khá (từ)<Input type="number" defaultValue={SETTINGS.fair} className="w-32" /></label>
            <label className="grid gap-1">Tỷ lệ liên đới (% điểm của lỗi, cho Trưởng đơn vị và Tập thể)<Input type="number" defaultValue={SETTINGS.lienDoi} className="w-32" /></label>
            <Button className="w-fit" onClick={() => toast.info("Minh họa: lưu cài đặt.")}>Lưu</Button>
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </>
  )
}
