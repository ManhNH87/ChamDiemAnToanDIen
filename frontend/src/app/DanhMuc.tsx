import { useState } from "react"
import { toast } from "sonner"
import { MoreHorizontal, Plus, Search, Upload } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import type { ScreenProps } from "@/shell/types"
import { api, type Criterion, type Dept, type Employee, type LdMode, type Scope } from "./api"
import { DeptSelect, FormDialog, ImportDialog, useDepts } from "./dialogs"
import { useCan } from "./session"
import { dmy, fmt, LD_LABEL, Loadable, refresh, RULE_LABEL, SCOPE_LABEL, useApi } from "./store"

const ok = "bg-green-100 text-green-800"
const parseNum = (t: string) => { const s = t.trim(); return Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s) }

function NoDept() {
  return <Empty className="border"><EmptyHeader><EmptyTitle>Chưa có phòng ban</EmptyTitle><EmptyDescription>Thêm phòng ban ở thẻ “Phòng ban” trước.</EmptyDescription></EmptyHeader></Empty>
}

function EmployeeForm({ edit, open, onClose, depts }: { edit?: Employee; open: boolean; onClose: () => void; depts: Dept[] }) {
  const [f, setF] = useState({ code: "", name: "", dept_id: 0, title: "", joined: "" })
  const [key, setKey] = useState<string>()
  const k = open ? String(edit?.id ?? "new") : undefined
  if (k !== key) { setKey(k); setF({ code: edit?.code ?? "", name: edit?.name ?? "", dept_id: edit?.dept_id ?? depts[0]?.id ?? 0, title: edit?.title ?? "", joined: edit?.joined ?? "" }) }
  return (
    <FormDialog open={open} onClose={onClose} title={edit ? `Sửa ${edit.name}` : "Thêm nhân viên"}
      onSave={() => api.saveEmployee({ ...f, joined: f.joined || null }, edit?.id)}>
      <div className="grid grid-cols-2 gap-3">
        <Field><FieldLabel>Mã NV</FieldLabel><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="NV001" /><FieldDescription>Không trùng, sau này dùng để đăng nhập.</FieldDescription></Field>
        <Field><FieldLabel>Họ tên</FieldLabel><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field><FieldLabel>Phòng ban</FieldLabel><DeptSelect depts={depts} value={f.dept_id} onChange={(v) => setF({ ...f, dept_id: v as number })} /></Field>
        <Field><FieldLabel>Chức vụ</FieldLabel><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field><FieldLabel>Ngày vào làm</FieldLabel><Input type="date" value={f.joined} onChange={(e) => setF({ ...f, joined: e.target.value })} /></Field>
      </div>
    </FormDialog>
  )
}

function NhanSu() {
  const depts = useDepts().data ?? []
  const [q, setQ] = useState("")
  const [dept, setDept] = useState<number | "all">("all")
  const [showLeft, setShowLeft] = useState(false)
  const [form, setForm] = useState<Employee | "new" | null>(null)
  const [imp, setImp] = useState(false)
  const data = useApi(() => api.employees(showLeft), [showLeft])
  const toggle = async (e: Employee) => {
    try {
      if (e.active) { await api.leave(e.id); toast.success(`${e.name}: đã ẩn khỏi danh sách, lịch sử điểm vẫn giữ`) }
      else { await api.comeBack(e.id); toast.success(`${e.name}: đã đưa trở lại danh sách`) }
      refresh()
    } catch (x) { toast.error((x as Error).message) }
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="w-56"><InputGroupAddon><Search /></InputGroupAddon><InputGroupInput placeholder="Tìm mã hoặc tên" value={q} onChange={(e) => setQ(e.target.value)} /></InputGroup>
        <DeptSelect all value={dept} onChange={setDept} />
        <label className="text-muted-foreground flex items-center gap-2 text-sm"><Switch checked={showLeft} onCheckedChange={setShowLeft} /> Hiện người đã nghỉ</label>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => setImp(true)} disabled={!depts.length}><Upload /> Nhập Excel</Button>
          <Button onClick={() => setForm("new")} disabled={!depts.length}><Plus /> Thêm nhân viên</Button>
        </div>
      </div>
      {!depts.length ? <NoDept /> : (
        <Loadable q={data}>
          {(all) => {
            const k = q.trim().toLowerCase()
            const rows = all.filter((e) => (dept === "all" || e.dept_id === dept) && (!k || e.name.toLowerCase().includes(k) || e.code.toLowerCase().includes(k)))
            return !rows.length ? <Empty className="border"><EmptyHeader><EmptyTitle>{all.length ? "Không có nhân viên phù hợp" : "Chưa có nhân viên"}</EmptyTitle><EmptyDescription>{all.length ? "Thử đổi bộ lọc." : "Bấm “Thêm nhân viên” hoặc “Nhập Excel”."}</EmptyDescription></EmptyHeader></Empty> : (
              <>
                <div className="bg-card rounded-md border">
                  <Table>
                    <TableHeader className="bg-secondary"><TableRow><TableHead>Mã NV</TableHead><TableHead>Họ tên</TableHead><TableHead>Phòng ban</TableHead><TableHead>Ngày vào làm</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
                    <TableBody>
                      {rows.map((e) => (
                        <TableRow key={e.id} className={e.active ? "" : "text-muted-foreground"}>
                          <TableCell className="font-medium">{e.code}</TableCell>
                          <TableCell><div>{e.name}</div>{e.title && <div className="text-muted-foreground text-xs">{e.title}</div>}</TableCell>
                          <TableCell>{e.dept_name}</TableCell><TableCell>{dmy(e.joined)}</TableCell>
                          <TableCell>{e.active ? <Badge className={ok}>Đang làm</Badge> : <Badge variant="outline">Đã nghỉ</Badge>}</TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={() => setForm(e)}>Sửa thông tin</DropdownMenuItem>
                                <DropdownMenuItem variant={e.active ? "destructive" : "default"} onSelect={() => toggle(e)}>{e.active ? "Đánh dấu nghỉ việc" : "Đi làm lại"}</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <p className="text-muted-foreground text-xs">{rows.length} người</p>
              </>
            )
          }}
        </Loadable>
      )}
      <EmployeeForm open={form !== null} edit={form && form !== "new" ? form : undefined} onClose={() => setForm(null)} depts={depts} />
      <ImportDialog open={imp} onClose={() => setImp(false)} title="Nhập danh sách nhân sự" cols="Mã NV, Họ tên, Phòng ban, Chức vụ, Ngày vào làm"
        template={api.employeeTemplate} upload={api.importEmployees}
        extra={<p className="text-muted-foreground text-sm">Tên phòng ban trong file phải khớp với danh sách phòng ban đã có.</p>} />
    </div>
  )
}

function CriterionForm({ edit, open, onClose, deptId, deptName }: { edit?: Criterion; open: boolean; onClose: () => void; deptId: number; deptName: string }) {
  const [f, setF] = useState({ code: "", content: "", group: "", points: "", htnv: "" })
  const [key, setKey] = useState<string>()
  const k = open ? String(edit?.id ?? "new") : undefined
  if (k !== key) { setKey(k); setF({ code: edit?.code ?? "", content: edit?.content ?? "", group: edit?.group ?? "", points: edit ? fmt(edit.points) : "", htnv: edit ? fmt(edit.htnv) : "0" }) }
  return (
    <FormDialog open={open} onClose={onClose} title={edit ? `Sửa tiêu chí ${edit.code}` : `Thêm tiêu chí – ${deptName}`}
      onSave={() => {
        const points = parseNum(f.points || "0"), htnv = parseNum(f.htnv || "0")
        if (!Number.isFinite(points) || !Number.isFinite(htnv) || points < 0 || htnv < 0 || points + htnv <= 0)
          return Promise.reject(new Error("Điểm trừ là số không âm, ít nhất một điểm lớn hơn 0, ví dụ 5 hoặc 2,5."))
        return api.saveCriterion({ dept_id: deptId, code: f.code, content: f.content, group: f.group, points, htnv }, edit?.id)
      }}>
      <div className="grid grid-cols-3 gap-3">
        <Field><FieldLabel>Mã tiêu chí</FieldLabel><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="VH-01" /></Field>
        <Field className="col-span-2"><FieldLabel>Nhóm</FieldLabel><Input value={f.group} onChange={(e) => setF({ ...f, group: e.target.value })} placeholder="Trang bị bảo hộ" /></Field>
      </div>
      <Field><FieldLabel>Nội dung</FieldLabel><Textarea rows={2} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field><FieldLabel>Điểm trừ ATĐ</FieldLabel><Input value={f.points} onChange={(e) => setF({ ...f, points: e.target.value })} placeholder="5 hoặc 2,5" /></Field>
        <Field><FieldLabel>Điểm trừ HTNV</FieldLabel><Input value={f.htnv} onChange={(e) => setF({ ...f, htnv: e.target.value })} placeholder="0" /></Field>
      </div>
    </FormDialog>
  )
}

function TieuChiChung() {
  const data = useApi(() => api.commonCriteria(), [])
  const [q, setQ] = useState(""); const [lv, setLv] = useState(""); const [dt, setDt] = useState(""); const [scope, setScope] = useState("")
  const [ld, setLd] = useState(""); const [rule, setRule] = useState(""); const [more, setMore] = useState(false); const [imp, setImp] = useState(false)
  const toggle = async (c: Criterion) => {
    try { await api.setCriterionActive(c.id, !c.active); toast.success(c.active ? `Đã ngưng dùng ${c.code}` : `Đã dùng lại ${c.code}`); refresh() }
    catch (x) { toast.error((x as Error).message) }
  }
  return (
    <div className="flex flex-col gap-3">
      <Loadable q={data}>
        {(all) => {
          const k = q.trim().toLowerCase()
          const rows = all.filter((c) => (!lv || c.group === lv) && (!dt || c.target === dt) && (!ld || c.ld_mode === ld) && (!scope || c.scopes.includes(scope as Scope))
            && (!rule || (rule === "PROGRESSIVE" ? c.rule.startsWith("PROGRESSIVE") : c.rule === rule))
            && (!k || `${c.code} ${c.content}`.toLowerCase().includes(k)))
          const shown = more ? rows : rows.slice(0, 50)
          return (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <InputGroup className="w-60"><InputGroupAddon><Search /></InputGroupAddon><InputGroupInput placeholder="Tìm mã hoặc hành vi" value={q} onChange={(e) => setQ(e.target.value)} /></InputGroup>
                <NativeSelect value={lv} onChange={(e) => setLv(e.target.value)}><NativeSelectOption value="">Mọi lĩnh vực</NativeSelectOption>{[...new Set(all.map((c) => c.group))].map((x) => <NativeSelectOption key={x} value={x}>{x}</NativeSelectOption>)}</NativeSelect>
                <NativeSelect value={dt} onChange={(e) => setDt(e.target.value)}><NativeSelectOption value="">Mọi đối tượng</NativeSelectOption>{[...new Set(all.map((c) => c.target))].sort().map((x) => <NativeSelectOption key={x} value={x}>{x}</NativeSelectOption>)}</NativeSelect>
                <NativeSelect value={scope} onChange={(e) => setScope(e.target.value)}><NativeSelectOption value="">Mọi phạm vi</NativeSelectOption>{(Object.keys(SCOPE_LABEL) as Scope[]).map((x) => <NativeSelectOption key={x} value={x}>{SCOPE_LABEL[x]}</NativeSelectOption>)}</NativeSelect>
                <NativeSelect value={ld} onChange={(e) => setLd(e.target.value)}><NativeSelectOption value="">Mọi mức liên đới</NativeSelectOption>{(Object.keys(LD_LABEL) as LdMode[]).map((x) => <NativeSelectOption key={x} value={x}>{LD_LABEL[x]}</NativeSelectOption>)}</NativeSelect>
                <NativeSelect value={rule} onChange={(e) => setRule(e.target.value)}><NativeSelectOption value="">Mọi cách xử lý</NativeSelectOption><NativeSelectOption value="STANDARD">Thường</NativeSelectOption><NativeSelectOption value="PROGRESSIVE">Lũy tiến</NativeSelectOption><NativeSelectOption value="SUSPEND_HTNV_3_6_MONTHS">Cắt HTNV 3–6 tháng</NativeSelectOption><NativeSelectOption value="CUSTOM_SCORE_10_100">Điểm tùy chỉnh</NativeSelectOption></NativeSelect>
                <Button className="ml-auto" onClick={() => setImp(true)}><Upload /> Nhập bộ tiêu chí</Button>
              </div>
              {!all.length ? <Empty className="border"><EmptyHeader><EmptyTitle>Chưa có bộ tiêu chí chung</EmptyTitle><EmptyDescription>Bấm “Nhập bộ tiêu chí” và chọn file JSON chuẩn hóa (ví dụ Danh_Muc_Tieu_Chi_ATD_HTNV_ChuanHoa-v2.json) hoặc file Excel.</EmptyDescription></EmptyHeader></Empty> : (
                <>
                  <p className="text-muted-foreground text-sm">Đang xem {rows.length} / {all.length} tiêu chí · {all.filter((c) => c.active).length} đang dùng</p>
                  <div className="bg-card rounded-md border">
                    <Table>
                      <TableHeader className="bg-secondary"><TableRow><TableHead className="w-24">Mã</TableHead><TableHead>Hành vi vi phạm</TableHead><TableHead>Phạm vi</TableHead><TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead><TableHead>Liên đới</TableHead><TableHead>Xử lý đặc biệt</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
                      <TableBody>
                        {shown.map((c) => (
                          <TableRow key={c.id} className={c.active ? "" : "text-muted-foreground"}>
                            <TableCell className="font-medium">{c.code}{!c.active && <div><Badge variant="outline">Ngưng dùng</Badge></div>}</TableCell>
                            <TableCell className="max-w-md whitespace-normal">{c.content}<div className="text-muted-foreground text-xs">{[c.target, c.unit].filter(Boolean).join(" · ")}</div></TableCell>
                            <TableCell><div className="flex flex-wrap gap-1">{c.scopes.map((x) => <Badge key={x} variant="outline">{SCOPE_LABEL[x]}</Badge>)}</div></TableCell>
                            <TableCell className="text-right tabular-nums">{fmt(c.atd)}</TableCell>
                            <TableCell className="text-right tabular-nums">{fmt(c.htnv)}</TableCell>
                            <TableCell className="max-w-52 whitespace-normal"><Badge variant={c.ld_mode === "MANDATORY" ? "default" : c.ld_mode === "OPTIONAL" ? "secondary" : "outline"}>{LD_LABEL[c.ld_mode]}</Badge>
                              {c.ld_mode !== "NONE" && <div className="text-muted-foreground text-xs">{c.ld_desc}</div>}</TableCell>
                            <TableCell>{c.rule !== "STANDARD" && <Badge className="bg-amber-100 text-amber-900">{RULE_LABEL[c.rule]}</Badge>}</TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
                                <DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => toggle(c)}>{c.active ? "Ngưng dùng" : "Dùng lại"}</DropdownMenuItem></DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {rows.length > shown.length && <Button variant="ghost" onClick={() => setMore(true)}>Xem tất cả {rows.length} tiêu chí</Button>}
                </>
              )}
            </>
          )
        }}
      </Loadable>
      <p className="text-muted-foreground text-xs">Muốn sửa tiêu chí chung: sửa trong file rồi nhập lại, tiêu chí trùng mã được ghi đè. Các lượt đã trừ giữ nguyên số điểm lúc trừ.</p>
      <ImportDialog open={imp} onClose={() => setImp(false)} title="Nhập bộ tiêu chí chung Công ty" accept=".json,.xlsx"
        desc="Chọn file JSON chuẩn hóa (có “metadata” và “data”) hoặc file Excel cùng các cột như file mẫu. Tiêu chí trùng mã được ghi đè; dòng lỗi được bỏ qua và liệt kê."
        template={api.commonTemplate} upload={api.importCommon} />
    </div>
  )
}

function TieuChi() {
  const depts = useDepts().data ?? []
  const [picked, setPicked] = useState<number>()
  const dept = picked ?? depts[0]?.id
  const [form, setForm] = useState<Criterion | "new" | null>(null)
  const [imp, setImp] = useState(false)
  const data = useApi(() => (dept ? api.criteria(dept) : Promise.resolve([])), [dept])
  const deptName = depts.find((d) => d.id === dept)?.name ?? ""
  const toggle = async (c: Criterion) => {
    try { await api.setCriterionActive(c.id, !c.active); toast.success(c.active ? `Đã ngưng dùng ${c.code}` : `Đã dùng lại ${c.code}`); refresh() }
    catch (x) { toast.error((x as Error).message) }
  }
  if (!depts.length) return <NoDept />
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <DeptSelect depts={depts} value={dept ?? "all"} onChange={(v) => setPicked(v as number)} />
        {data.data && <span className="text-muted-foreground text-sm">{data.data.filter((c) => c.active).length} tiêu chí đang dùng</span>}
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => setImp(true)}><Upload /> Tải Excel tiêu chí riêng</Button>
          <Button onClick={() => setForm("new")}><Plus /> Thêm tiêu chí riêng</Button>
        </div>
      </div>
      <Loadable q={data}>
        {(rows) => !rows.length ? <Empty className="border"><EmptyHeader><EmptyTitle>{deptName} chưa có tiêu chí riêng</EmptyTitle><EmptyDescription>Bộ tiêu chí chung vẫn dùng được cho phòng này. Muốn thêm tiêu chí riêng, bấm “Thêm tiêu chí riêng” hoặc “Tải Excel tiêu chí riêng”.</EmptyDescription></EmptyHeader></Empty> : (
          <div className="bg-card rounded-md border">
            <Table>
              <TableHeader className="bg-secondary"><TableRow><TableHead className="w-24">Mã</TableHead><TableHead>Nội dung</TableHead><TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
              <TableBody>
                {rows.map((c) => (
                  <TableRow key={c.id} className={c.active ? "" : "text-muted-foreground"}>
                    <TableCell className="font-medium">{c.code}</TableCell>
                    <TableCell className="whitespace-normal"><div>{c.content}</div>{c.group && <div className="text-muted-foreground text-xs">{c.group}</div>}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{fmt(c.atd)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{fmt(c.htnv)}</TableCell>
                    <TableCell>{c.active ? <Badge className={ok}>Đang dùng</Badge> : <Badge variant="outline">Ngưng dùng</Badge>}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setForm(c)}>Sửa</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => toggle(c)}>{c.active ? "Ngưng dùng" : "Dùng lại"}</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Loadable>
      <p className="text-muted-foreground text-xs">Sửa số điểm của tiêu chí không làm thay đổi các lượt đã trừ trước đó.</p>
      {dept && <CriterionForm open={form !== null} edit={form && form !== "new" ? form : undefined} onClose={() => setForm(null)} deptId={dept} deptName={deptName} />}
      <ImportDialog open={imp} onClose={() => setImp(false)} title="Tải tiêu chí từ Excel" cols="Mã tiêu chí, Nội dung, Nhóm, Điểm trừ ATĐ, Điểm trừ HTNV (cột HTNV có thể bỏ trống)"
        template={api.criteriaTemplate} upload={(f) => api.importCriteria(dept!, f)}
        extra={<p className="text-sm">Áp dụng cho: <b>{deptName}</b></p>} />
    </div>
  )
}

function HeadSelect({ d, emps }: { d: Dept; emps: Employee[] }) {
  const change = async (v: string) => {
    try { const r = await api.setHead(d.id, v ? Number(v) : null); toast.success(r.head_name ? `${d.name}: Trưởng đơn vị là ${r.head_name}` : `${d.name}: đã bỏ chọn Trưởng đơn vị`); refresh() }
    catch (x) { toast.error((x as Error).message) }
  }
  return (
    <NativeSelect value={d.head_id ?? ""} onChange={(e) => change(e.target.value)} aria-label={`Trưởng đơn vị ${d.name}`}>
      <NativeSelectOption value="">Chưa chọn</NativeSelectOption>
      {emps.filter((e) => e.dept_id === d.id).map((e) => <NativeSelectOption key={e.id} value={e.id}>{e.code} · {e.name}</NativeSelectOption>)}
    </NativeSelect>
  )
}

function PhongBan() {
  const data = useDepts()
  const emps = useApi(() => api.employees(), []).data ?? []
  const [form, setForm] = useState<Dept | "new" | null>(null)
  const [name, setName] = useState("")
  const edit = form && form !== "new" ? form : undefined
  const openForm = (d: Dept | "new") => { setName(d === "new" ? "" : d.name); setForm(d) }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex"><Button className="ml-auto" onClick={() => openForm("new")}><Plus /> Thêm phòng ban</Button></div>
      <Loadable q={data}>
        {(rows) => !rows.length ? <Empty className="border"><EmptyHeader><EmptyTitle>Chưa có phòng ban</EmptyTitle><EmptyDescription>Bấm “Thêm phòng ban” để thêm 6 phòng ban, phân xưởng.</EmptyDescription></EmptyHeader></Empty> : (
          <div className="bg-card rounded-md border">
            <Table>
              <TableHeader className="bg-secondary"><TableRow><TableHead>Tên phòng ban, phân xưởng</TableHead><TableHead className="text-right">Nhân viên đang làm</TableHead><TableHead>Trưởng đơn vị (nhận liên đới)</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
              <TableBody>
                {rows.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell className="text-right">{d.active_count}</TableCell>
                    <TableCell><div className="flex items-center gap-2"><HeadSelect d={d} emps={emps} />{!d.head_id && <Badge className="bg-amber-100 text-amber-900">Chưa chọn</Badge>}</div></TableCell>
                    <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => openForm(d)}>Sửa tên</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Loadable>
      <FormDialog open={form !== null} onClose={() => setForm(null)} title={edit ? "Sửa tên phòng ban" : "Thêm phòng ban"} onSave={() => api.saveDept(name, edit?.id)}>
        <Field><FieldLabel>Tên</FieldLabel><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Phân xưởng Vận hành" /></Field>
      </FormDialog>
    </div>
  )
}

export function DanhMuc(_: ScreenProps) {
  const staff = useCan("staff")
  const crit = useCan("criteria")
  return (
    <>
      <h2 className="font-heading text-primary text-xl font-bold">Danh mục</h2>
      <Tabs defaultValue={staff ? "ns" : "tcc"}>
        <TabsList>
          {staff && <TabsTrigger value="ns">Nhân sự</TabsTrigger>}
          {crit && <TabsTrigger value="tcc">Tiêu chí chung</TabsTrigger>}
          {crit && <TabsTrigger value="tc">Tiêu chí riêng</TabsTrigger>}
          {staff && <TabsTrigger value="pb">Phòng ban</TabsTrigger>}
        </TabsList>
        {staff && <TabsContent value="ns"><NhanSu /></TabsContent>}
        {crit && <TabsContent value="tcc"><TieuChiChung /></TabsContent>}
        {crit && <TabsContent value="tc"><TieuChi /></TabsContent>}
        {staff && <TabsContent value="pb"><PhongBan /></TabsContent>}
      </Tabs>
    </>
  )
}
