import { useState } from "react"
import { toast } from "sonner"
import { MoreHorizontal, Plus, Search, Upload } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import type { ScreenProps } from "@/shell/types"
import { api, type Criterion, type Dept, type Employee } from "./api"
import { DeptSelect, FormDialog, ImportDialog, useDepts } from "./dialogs"
import { useCan } from "./session"
import { dmy, fmt, Loadable, refresh, useApi } from "./store"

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
  const [f, setF] = useState({ code: "", content: "", group: "", points: "" })
  const [key, setKey] = useState<string>()
  const k = open ? String(edit?.id ?? "new") : undefined
  if (k !== key) { setKey(k); setF({ code: edit?.code ?? "", content: edit?.content ?? "", group: edit?.group ?? "", points: edit ? fmt(edit.points) : "" }) }
  return (
    <FormDialog open={open} onClose={onClose} title={edit ? `Sửa tiêu chí ${edit.code}` : `Thêm tiêu chí – ${deptName}`}
      onSave={() => {
        const points = parseNum(f.points)
        if (!Number.isFinite(points) || points <= 0) return Promise.reject(new Error("Số điểm trừ phải là số lớn hơn 0, ví dụ 5 hoặc 2,5."))
        return api.saveCriterion({ dept_id: deptId, code: f.code, content: f.content, group: f.group, points }, edit?.id)
      }}>
      <div className="grid grid-cols-3 gap-3">
        <Field><FieldLabel>Mã tiêu chí</FieldLabel><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="VH-01" /></Field>
        <Field className="col-span-2"><FieldLabel>Nhóm</FieldLabel><Input value={f.group} onChange={(e) => setF({ ...f, group: e.target.value })} placeholder="Trang bị bảo hộ" /></Field>
      </div>
      <Field><FieldLabel>Nội dung</FieldLabel><Textarea rows={2} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} /></Field>
      <Field className="w-44"><FieldLabel>Số điểm trừ</FieldLabel><Input value={f.points} onChange={(e) => setF({ ...f, points: e.target.value })} placeholder="5 hoặc 2,5" /></Field>
    </FormDialog>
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
          <Button variant="outline" onClick={() => setImp(true)}><Upload /> Tải Excel tiêu chí</Button>
          <Button onClick={() => setForm("new")}><Plus /> Thêm tiêu chí</Button>
        </div>
      </div>
      <Loadable q={data}>
        {(rows) => !rows.length ? <Empty className="border"><EmptyHeader><EmptyTitle>{deptName} chưa có tiêu chí</EmptyTitle><EmptyDescription>Bấm “Thêm tiêu chí” hoặc “Tải Excel tiêu chí”.</EmptyDescription></EmptyHeader></Empty> : (
          <div className="bg-card rounded-md border">
            <Table>
              <TableHeader className="bg-secondary"><TableRow><TableHead className="w-24">Mã</TableHead><TableHead>Nội dung</TableHead><TableHead className="text-right">Điểm trừ</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
              <TableBody>
                {rows.map((c) => (
                  <TableRow key={c.id} className={c.active ? "" : "text-muted-foreground"}>
                    <TableCell className="font-medium">{c.code}</TableCell>
                    <TableCell className="whitespace-normal"><div>{c.content}</div>{c.group && <div className="text-muted-foreground text-xs">{c.group}</div>}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">−{fmt(c.points)}</TableCell>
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
      <ImportDialog open={imp} onClose={() => setImp(false)} title="Tải tiêu chí từ Excel" cols="Mã tiêu chí, Nội dung, Nhóm, Số điểm trừ"
        template={api.criteriaTemplate} upload={(f) => api.importCriteria(dept!, f)}
        extra={<p className="text-sm">Áp dụng cho: <b>{deptName}</b></p>} />
    </div>
  )
}

function PhongBan() {
  const data = useDepts()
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
              <TableHeader className="bg-secondary"><TableRow><TableHead>Tên phòng ban, phân xưởng</TableHead><TableHead className="text-right">Nhân viên đang làm</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
              <TableBody>
                {rows.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell className="text-right">{d.active_count}</TableCell>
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
      <Tabs defaultValue={staff ? "ns" : "tc"}>
        <TabsList>
          {staff && <TabsTrigger value="ns">Nhân sự</TabsTrigger>}
          {crit && <TabsTrigger value="tc">Tiêu chí trừ điểm</TabsTrigger>}
          {staff && <TabsTrigger value="pb">Phòng ban</TabsTrigger>}
        </TabsList>
        {staff && <TabsContent value="ns"><NhanSu /></TabsContent>}
        {crit && <TabsContent value="tc"><TieuChi /></TabsContent>}
        {staff && <TabsContent value="pb"><PhongBan /></TabsContent>}
      </Tabs>
    </>
  )
}
