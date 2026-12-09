import { useState } from "react"
import { toast } from "sonner"
import { MoreHorizontal, Plus, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ScreenProps } from "@/shell/types"
import { accounts, depts, PERMS } from "./mock"
import { FormDialog } from "./dialogs"
import { deptName, log, set, useStore } from "./store"

const stateBadge = {
  ok: <Badge className="bg-green-100 text-green-800">Hoạt động</Badge>,
  locked: <Badge className="bg-red-100 text-red-800">Đang khóa</Badge>,
  "must-change": <Badge className="bg-amber-100 text-amber-900">Chưa đổi mật khẩu</Badge>,
}

function NguoiDung() {
  const s = useStore()
  const [q, setQ] = useState("")
  const [grp, setGrp] = useState("all")
  const [form, setForm] = useState<string | null>(null)
  const [reset, setReset] = useState<string | null>(null)
  const rows = accounts.filter((a) => (grp === "all" || a.groupId === grp) && (!q || a.name.toLowerCase().includes(q.toLowerCase()) || a.empId.toLowerCase().includes(q.toLowerCase())))
  const edit = accounts.find((a) => a.empId === form)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="w-64"><InputGroupAddon><Search /></InputGroupAddon><InputGroupInput placeholder="Tìm mã hoặc tên" value={q} onChange={(e) => setQ(e.target.value)} /></InputGroup>
        <NativeSelect value={grp} onChange={(e) => setGrp(e.target.value)}>
          <NativeSelectOption value="all">Tất cả nhóm quyền</NativeSelectOption>
          {s.groups.map((g) => <NativeSelectOption key={g.id} value={g.id}>{g.name}</NativeSelectOption>)}
        </NativeSelect>
        <Button className="ml-auto" onClick={() => setForm("")}><Plus /> Thêm tài khoản</Button>
      </div>
      <div className="bg-card max-h-[560px] overflow-y-auto rounded-md border">
        <Table>
          <TableHeader className="bg-secondary sticky top-0"><TableRow><TableHead>Tên đăng nhập</TableHead><TableHead>Nhóm quyền</TableHead><TableHead>Phòng phụ trách</TableHead><TableHead>Đăng nhập gần nhất</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.empId}>
                <TableCell><div className="font-medium">{a.empId}</div><div className="text-muted-foreground text-xs">{a.name}</div></TableCell>
                <TableCell>{s.groups.find((g) => g.id === a.groupId)?.name}</TableCell>
                <TableCell>{a.deptIds.map(deptName).join(", ")}</TableCell>
                <TableCell>{a.lastLogin}</TableCell>
                <TableCell>{stateBadge[a.state]}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setForm(a.empId)}>Sửa thông tin, nhóm quyền</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setReset(a.empId)}>Đặt lại mật khẩu</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {a.state === "locked"
                        ? <DropdownMenuItem onSelect={() => { log("Mở khóa tài khoản", a.empId); toast.success("Đã mở khóa") }}>Mở khóa</DropdownMenuItem>
                        : <DropdownMenuItem variant="destructive" onSelect={() => { log("Khóa tài khoản", a.empId); toast.success("Đã khóa tài khoản") }}>Khóa tài khoản</DropdownMenuItem>}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <FormDialog open={form !== null} onClose={() => setForm(null)} title={edit ? `Sửa tài khoản ${edit.empId}` : "Thêm tài khoản"}>
        <div className="grid grid-cols-2 gap-3">
          <Field><FieldLabel>Tên đăng nhập (mã NV)</FieldLabel><Input defaultValue={edit?.empId} disabled={!!edit} /></Field>
          <Field><FieldLabel>Họ tên</FieldLabel><Input defaultValue={edit?.name} /></Field>
          <Field><FieldLabel>Nhóm quyền</FieldLabel>
            <NativeSelect defaultValue={edit?.groupId ?? "staff"}>{s.groups.map((g) => <NativeSelectOption key={g.id} value={g.id}>{g.name}</NativeSelectOption>)}</NativeSelect>
          </Field>
          <Field><FieldLabel>Phòng phụ trách</FieldLabel>
            <NativeSelect defaultValue={edit?.deptIds[0] ?? ""}><NativeSelectOption value="">Không</NativeSelectOption>{depts.map((d) => <NativeSelectOption key={d.id} value={d.id}>{d.name}</NativeSelectOption>)}</NativeSelect>
            <FieldDescription>Dùng cho nhóm Quản lý phòng.</FieldDescription>
          </Field>
          {!edit && <Field><FieldLabel>Mật khẩu ban đầu</FieldLabel><Input type="password" /><FieldDescription>Người dùng phải đổi ở lần đầu đăng nhập.</FieldDescription></Field>}
        </div>
      </FormDialog>
      <FormDialog open={reset !== null} onClose={() => setReset(null)} title={`Đặt lại mật khẩu ${reset ?? ""}`} saveText="Đặt lại" onSave={() => log("Đặt lại mật khẩu", `Tài khoản ${reset}`)}>
        <Field><FieldLabel>Mật khẩu tạm</FieldLabel><Input type="password" /><FieldDescription>Người dùng phải đổi ở lần đăng nhập tiếp theo.</FieldDescription></Field>
      </FormDialog>
    </div>
  )
}

function NhomQuyen() {
  const s = useStore()
  const [add, setAdd] = useState(false)
  const toggle = (gid: string, pid: string) => {
    const g = s.groups.find((x) => x.id === gid)!
    const on = g.perms.includes(pid)
    set((st) => ({ groups: st.groups.map((x) => x.id !== gid ? x : { ...x, perms: on ? x.perms.filter((p) => p !== pid) : [...x.perms, pid] }) }))
    log("Đổi quyền", `Nhóm ${g.name}: ${on ? "bỏ" : "thêm"} ${PERMS.find((p) => p.id === pid)!.label}`)
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center"><p className="text-muted-foreground text-sm">Đánh dấu chức năng mỗi nhóm được dùng. Thay đổi có hiệu lực ở lần đăng nhập tiếp theo.</p>
        <Button className="ml-auto" onClick={() => setAdd(true)}><Plus /> Thêm nhóm</Button></div>
      <div className="bg-card rounded-md border">
        <Table>
          <TableHeader className="bg-secondary"><TableRow><TableHead>Chức năng</TableHead>{s.groups.map((g) => <TableHead key={g.id} className="text-center">{g.name}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {PERMS.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.label}</TableCell>
                {s.groups.map((g) => (
                  <TableCell key={g.id} className="text-center">
                    <Checkbox checked={g.perms.includes(p.id)} disabled={g.id === "admin"} onCheckedChange={() => toggle(g.id, p.id)} aria-label={`${g.name}: ${p.label}`} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <FormDialog open={add} onClose={() => setAdd(false)} title="Thêm nhóm quyền">
        <Field><FieldLabel>Tên nhóm</FieldLabel><Input placeholder="Ví dụ: Tổ trưởng" /></Field>
      </FormDialog>
    </div>
  )
}

function NhatKy() {
  const s = useStore()
  const [act, setAct] = useState("all")
  const acts = [...new Set(s.logs.map((l) => l.action))]
  const rows = s.logs.filter((l) => act === "all" || l.action === act)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <NativeSelect value={act} onChange={(e) => setAct(e.target.value)}>
          <NativeSelectOption value="all">Tất cả việc</NativeSelectOption>{acts.map((a) => <NativeSelectOption key={a} value={a}>{a}</NativeSelectOption>)}
        </NativeSelect>
        <span className="text-muted-foreground text-sm">Nhật ký chỉ được ghi thêm, không ai sửa hay xóa được.</span>
      </div>
      <div className="bg-card rounded-md border">
        <Table>
          <TableHeader className="bg-secondary"><TableRow><TableHead className="w-40">Thời điểm</TableHead><TableHead>Người làm</TableHead><TableHead>Việc</TableHead><TableHead>Nội dung</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((l, i) => (
              <TableRow key={i}><TableCell className="tabular-nums">{l.at}</TableCell><TableCell>{l.who}</TableCell><TableCell><Badge variant="outline">{l.action}</Badge></TableCell><TableCell className="whitespace-normal">{l.detail}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function CaiDat() {
  const s = useStore()
  const st = s.settings
  const num = (k: keyof typeof st, label: string, hint?: string) => (
    <Field><FieldLabel>{label}</FieldLabel>
      <Input type="number" value={st[k]} onChange={(e) => set({ settings: { ...st, [k]: Number(e.target.value) } })} />
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  )
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Điểm và xếp loại</CardTitle><CardDescription>Áp dụng cho bảng điểm mọi tháng chưa khóa.</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-3 gap-3">
          {num("start", "Điểm đầu tháng")}
          {num("good", "Tốt: từ", "điểm trở lên")}
          {num("fair", "Khá: từ", "đến dưới mức Tốt")}
        </CardContent>
        <CardFooter className="text-muted-foreground text-xs">Dưới {st.fair} điểm: Cần nhắc nhở.</CardFooter>
      </Card>
      <Card>
        <CardHeader><CardTitle>Bảo mật đăng nhập</CardTitle><CardDescription>Cần bộ phận an toàn thông tin xác nhận.</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-3 gap-3">
          {num("maxFail", "Khóa khi sai", "lần liên tiếp")}
          {num("lockMin", "Thời gian khóa", "phút")}
          {num("idleMin", "Tự đăng xuất sau", "phút không thao tác")}
        </CardContent>
        <CardFooter className="text-muted-foreground text-xs">Mật khẩu: ít nhất 8 ký tự, có cả chữ và số.</CardFooter>
      </Card>
      <div className="lg:col-span-2"><Button onClick={() => { log("Đổi cài đặt", "Điểm và bảo mật"); toast.success("Đã lưu cài đặt") }}>Lưu cài đặt</Button></div>
    </div>
  )
}

export function QuanTri(_: ScreenProps) {
  return (
    <>
      <h2 className="font-heading text-primary text-xl font-bold">Quản trị hệ thống</h2>
      <Tabs defaultValue="nd">
        <TabsList><TabsTrigger value="nd">Người dùng</TabsTrigger><TabsTrigger value="nq">Nhóm quyền</TabsTrigger><TabsTrigger value="nk">Nhật ký thao tác</TabsTrigger><TabsTrigger value="cd">Cài đặt</TabsTrigger></TabsList>
        <TabsContent value="nd"><NguoiDung /></TabsContent>
        <TabsContent value="nq"><NhomQuyen /></TabsContent>
        <TabsContent value="nk"><NhatKy /></TabsContent>
        <TabsContent value="cd"><CaiDat /></TabsContent>
      </Tabs>
    </>
  )
}
