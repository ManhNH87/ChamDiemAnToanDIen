import { useState } from "react"
import { toast } from "sonner"
import { MoreHorizontal, Plus, Search, Upload } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import type { ScreenProps } from "@/shell/types"
import { depts } from "./mock"
import { DeptSelect, FormDialog, ImportDialog } from "./dialogs"
import { deptName, fmt, log, set, useStore } from "./store"

const ok = "bg-green-100 text-green-800"

function NhanSu() {
  const s = useStore()
  const [q, setQ] = useState("")
  const [dept, setDept] = useState("all")
  const [showLeft, setShowLeft] = useState(false)
  const [form, setForm] = useState<string | null>(null) // "" = thêm mới, mã NV = sửa
  const [imp, setImp] = useState(false)
  const rows = s.employees
    .filter((e) => showLeft || e.active)
    .filter((e) => dept === "all" || e.deptId === dept)
    .filter((e) => !q || e.name.toLowerCase().includes(q.toLowerCase()) || e.id.toLowerCase().includes(q.toLowerCase()))
  const edit = s.employees.find((e) => e.id === form)
  const leave = (id: string) => {
    set((st) => ({ employees: st.employees.map((e) => (e.id === id ? { ...e, active: false } : e)) }))
    log("Đánh dấu nghỉ việc", id); toast.success("Đã ẩn khỏi danh sách, lịch sử điểm vẫn giữ")
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="w-64"><InputGroupAddon><Search /></InputGroupAddon><InputGroupInput placeholder="Tìm mã hoặc tên" value={q} onChange={(e) => setQ(e.target.value)} /></InputGroup>
        <DeptSelect all value={dept} onChange={setDept} />
        <label className="text-muted-foreground flex items-center gap-2 text-sm"><Switch checked={showLeft} onCheckedChange={setShowLeft} /> Hiện người đã nghỉ</label>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => setImp(true)}><Upload /> Nhập Excel</Button>
          <Button onClick={() => setForm("")}><Plus /> Thêm nhân viên</Button>
        </div>
      </div>
      <div className="bg-card rounded-md border">
        <Table>
          <TableHeader className="bg-secondary"><TableRow><TableHead>Mã NV</TableHead><TableHead>Họ tên</TableHead><TableHead>Phòng ban</TableHead><TableHead>Ngày vào làm</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
          <TableBody>
            {rows.map((e) => (
              <TableRow key={e.id} className={e.active ? "" : "text-muted-foreground"}>
                <TableCell className="font-medium">{e.id}</TableCell>
                <TableCell><div>{e.name}</div><div className="text-muted-foreground text-xs">{e.title}</div></TableCell>
                <TableCell>{deptName(e.deptId)}</TableCell><TableCell>{e.joined}</TableCell>
                <TableCell>{e.active ? <Badge className={ok}>Đang làm</Badge> : <Badge variant="outline">Đã nghỉ</Badge>}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setForm(e.id)}>Sửa thông tin</DropdownMenuItem>
                      {e.active && <DropdownMenuItem variant="destructive" onSelect={() => leave(e.id)}>Đánh dấu nghỉ việc</DropdownMenuItem>}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-muted-foreground text-xs">Dữ liệu minh họa {s.employees.length} người; bản thật khoảng 150 người.</p>
      <FormDialog open={form !== null} onClose={() => setForm(null)} title={edit ? `Sửa ${edit.name}` : "Thêm nhân viên"}>
        <div className="grid grid-cols-2 gap-3">
          <Field><FieldLabel>Mã NV</FieldLabel><Input defaultValue={edit?.id} disabled={!!edit} /></Field>
          <Field><FieldLabel>Họ tên</FieldLabel><Input defaultValue={edit?.name} /></Field>
          <Field><FieldLabel>Phòng ban</FieldLabel><DeptSelect value={edit?.deptId ?? "vh"} onChange={() => {}} /></Field>
          <Field><FieldLabel>Chức vụ</FieldLabel><Input defaultValue={edit?.title} /></Field>
          <Field><FieldLabel>Ngày vào làm</FieldLabel><Input defaultValue={edit?.joined} placeholder="dd/mm/yyyy" /></Field>
        </div>
      </FormDialog>
      <ImportDialog open={imp} onClose={() => setImp(false)} title="Nhập danh sách nhân sự" cols="Mã NV, Họ tên, Phòng ban, Chức vụ, Ngày vào làm"
        result={["Đã nhận 148 dòng: thêm mới 145, ghi đè 3", "Dòng 37: phòng ban “Phân xưởng Điện” không có trong danh sách, đã bỏ qua", "Dòng 102: thiếu Mã NV, đã bỏ qua"]} />
    </div>
  )
}

function TieuChi() {
  const s = useStore()
  const [dept, setDept] = useState("vh")
  const [form, setForm] = useState<string | null>(null)
  const [imp, setImp] = useState(false)
  const rows = s.criteria.filter((c) => c.deptId === dept)
  const edit = rows.find((c) => c.code === form)
  const stop = (code: string) => {
    set((st) => ({ criteria: st.criteria.map((c) => (c.deptId === dept && c.code === code ? { ...c, active: !c.active } : c)) }))
    toast.success("Đã cập nhật")
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <DeptSelect value={dept} onChange={setDept} />
        <span className="text-muted-foreground text-sm">{rows.filter((c) => c.active).length} tiêu chí đang dùng</span>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => setImp(true)}><Upload /> Tải Excel tiêu chí</Button>
          <Button onClick={() => setForm("")}><Plus /> Thêm tiêu chí</Button>
        </div>
      </div>
      <div className="bg-card rounded-md border">
        <Table>
          <TableHeader className="bg-secondary"><TableRow><TableHead className="w-24">Mã</TableHead><TableHead>Nội dung</TableHead><TableHead className="text-right">Điểm trừ</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.code} className={c.active ? "" : "text-muted-foreground"}>
                <TableCell className="font-medium">{c.code}</TableCell>
                <TableCell className="whitespace-normal"><div>{c.content}</div><div className="text-muted-foreground text-xs">{c.group}</div></TableCell>
                <TableCell className="text-right font-semibold tabular-nums">−{fmt(c.points)}</TableCell>
                <TableCell>{c.active ? <Badge className={ok}>Đang dùng</Badge> : <Badge variant="outline">Ngưng dùng</Badge>}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setForm(c.code)}>Sửa</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => stop(c.code)}>{c.active ? "Ngưng dùng" : "Dùng lại"}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-muted-foreground text-xs">Sửa số điểm của tiêu chí không làm thay đổi các lượt đã trừ trước đó.</p>
      <FormDialog open={form !== null} onClose={() => setForm(null)} title={edit ? `Sửa tiêu chí ${edit.code}` : `Thêm tiêu chí – ${deptName(dept)}`}>
        <div className="grid grid-cols-3 gap-3">
          <Field><FieldLabel>Mã tiêu chí</FieldLabel><Input defaultValue={edit?.code} disabled={!!edit} /></Field>
          <Field className="col-span-2"><FieldLabel>Nhóm</FieldLabel><Input defaultValue={edit?.group} /></Field>
        </div>
        <Field><FieldLabel>Nội dung</FieldLabel><Textarea rows={2} defaultValue={edit?.content} /></Field>
        <Field className="w-40"><FieldLabel>Số điểm trừ</FieldLabel><Input defaultValue={edit ? fmt(edit.points) : ""} placeholder="Ví dụ 5 hoặc 2,5" /></Field>
      </FormDialog>
      <ImportDialog open={imp} onClose={() => setImp(false)} title="Tải tiêu chí từ Excel" cols="Mã tiêu chí, Nội dung, Nhóm, Số điểm trừ"
        extra={<p className="text-sm">Áp dụng cho: <b>{deptName(dept)}</b></p>}
        result={["Đã nhận 2 tiêu chí: ghi đè 1 (VH-01: 10 điểm), thêm mới 1", "Dòng 3: thiếu mã tiêu chí, đã bỏ qua"]} />
    </div>
  )
}

function PhongBan() {
  const s = useStore()
  const [form, setForm] = useState<string | null>(null)
  const edit = depts.find((d) => d.id === form)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex"><Button className="ml-auto" onClick={() => setForm("")}><Plus /> Thêm phòng ban</Button></div>
      <div className="bg-card rounded-md border">
        <Table>
          <TableHeader className="bg-secondary"><TableRow><TableHead>Tên phòng ban, phân xưởng</TableHead><TableHead className="text-right">Nhân viên đang làm</TableHead><TableHead>Quản lý phụ trách</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {depts.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="font-medium">{d.name}</TableCell>
                <TableCell className="text-right">{s.employees.filter((e) => e.deptId === d.id && e.active).length}</TableCell>
                <TableCell>{d.manager}</TableCell>
                <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => setForm(d.id)}>Sửa tên</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <FormDialog open={form !== null} onClose={() => setForm(null)} title={edit ? "Sửa tên phòng ban" : "Thêm phòng ban"}>
        <Field><FieldLabel>Tên</FieldLabel><Input defaultValue={edit?.name} /></Field>
      </FormDialog>
    </div>
  )
}

export function DanhMuc(_: ScreenProps) {
  return (
    <>
      <h2 className="font-heading text-primary text-xl font-bold">Danh mục</h2>
      <Tabs defaultValue="ns">
        <TabsList><TabsTrigger value="ns">Nhân sự</TabsTrigger><TabsTrigger value="tc">Tiêu chí trừ điểm</TabsTrigger><TabsTrigger value="pb">Phòng ban</TabsTrigger></TabsList>
        <TabsContent value="ns"><NhanSu /></TabsContent>
        <TabsContent value="tc"><TieuChi /></TabsContent>
        <TabsContent value="pb"><PhongBan /></TabsContent>
      </Tabs>
    </>
  )
}
