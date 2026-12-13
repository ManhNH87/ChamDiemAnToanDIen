import { useState } from "react"
import { toast } from "sonner"
import { AlertTriangle, MoreHorizontal, Plus, Search, Users } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ScreenProps } from "@/shell/types"
import { api, type Account, type AccountState, type Dept, type Group, type Perm, type Settings } from "./api"
import { FormDialog, useDepts } from "./dialogs"
import { useCan, useMe } from "./session"
import { fmt, Loadable, refresh, useApi } from "./store"

const stateBadge: Record<AccountState, React.ReactNode> = {
  ok: <Badge className="bg-green-100 text-green-800">Hoạt động</Badge>,
  locked: <Badge className="bg-red-100 text-red-800">Đang khóa</Badge>,
  "temp-locked": <Badge className="bg-red-100 text-red-800">Tạm khóa do sai mật khẩu</Badge>,
  "must-change": <Badge className="bg-amber-100 text-amber-900">Chưa đổi mật khẩu</Badge>,
}
const dateTime = (iso: string | null) => (iso ? `${iso.slice(11, 16)} ${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "Chưa đăng nhập")
/** Nhóm cần chọn phòng phụ trách: có quyền theo phòng nhưng không xem toàn công ty */
const needsDepts = (g?: Group) => !!g && !g.perms.includes("view-all") && g.perms.some((p) => p === "view-dept" || p === "deduct" || p === "reply")

function DeptChecks({ depts, value, onChange }: { depts: Dept[]; value: number[]; onChange: (v: number[]) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
      {depts.map((d) => (
        <Label key={d.id} className="font-normal">
          <Checkbox checked={value.includes(d.id)} onCheckedChange={(c) => onChange(c ? [...value, d.id] : value.filter((x) => x !== d.id))} />
          {d.name}
        </Label>
      ))}
    </div>
  )
}

function NguoiDung() {
  const me = useMe()
  const accounts = useApi(() => api.accounts(), [])
  const groupsQ = useApi(() => api.groups(), [])
  const emps = useApi(() => api.employees(), [])
  const depts = useDepts().data ?? []
  const groups = groupsQ.data ?? []
  const [q, setQ] = useState("")
  const [grp, setGrp] = useState("all")
  const [add, setAdd] = useState(false)
  const [edit, setEdit] = useState<Account>()
  const [reset, setReset] = useState<Account>()
  const [bulk, setBulk] = useState(false)
  // Ô nhập trong các hộp thoại
  const [empId, setEmpId] = useState<number>()
  const [groupId, setGroupId] = useState<number>()
  const [deptIds, setDeptIds] = useState<number[]>([])
  const [pass, setPass] = useState("")

  const noAccount = (emps.data ?? []).filter((e) => !e.has_account)
  const staffGroup = groups.find((g) => g.key === "staff")
  const chosen = groups.find((g) => g.id === groupId)

  const openAdd = () => { setEmpId(noAccount[0]?.id); setGroupId(staffGroup?.id); setDeptIds([]); setPass(""); setAdd(true) }
  const openEdit = (a: Account) => { setGroupId(a.group_id); setDeptIds(a.dept_ids); setEdit(a) }
  const lock = async (a: Account, locked: boolean) => {
    try { await api.lockAccount(a.id, locked); toast.success(locked ? `Đã khóa tài khoản ${a.code}` : `Đã mở khóa ${a.code}`); refresh() } catch (x) { toast.error((x as Error).message) }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="w-64"><InputGroupAddon><Search /></InputGroupAddon><InputGroupInput placeholder="Tìm mã hoặc tên" value={q} onChange={(e) => setQ(e.target.value)} /></InputGroup>
        <NativeSelect value={grp} onChange={(e) => setGrp(e.target.value)}>
          <NativeSelectOption value="all">Tất cả nhóm quyền</NativeSelectOption>
          {groups.map((g) => <NativeSelectOption key={g.id} value={String(g.id)}>{g.name}</NativeSelectOption>)}
        </NativeSelect>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" disabled={!noAccount.length} onClick={() => { setPass(""); setBulk(true) }}><Users /> Tạo tài khoản cho tất cả nhân viên chưa có ({noAccount.length})</Button>
          <Button disabled={!noAccount.length} onClick={openAdd}><Plus /> Thêm tài khoản</Button>
        </div>
      </div>
      <Loadable q={accounts}>
        {(list) => {
          const k = q.trim().toLowerCase()
          const rows = list.filter((a) => (grp === "all" || String(a.group_id) === grp) && (!k || a.name.toLowerCase().includes(k) || a.code.toLowerCase().includes(k)))
          return (
            <div className="bg-card max-h-[600px] overflow-y-auto rounded-md border">
              <Table>
                <TableHeader className="bg-secondary sticky top-0 z-10"><TableRow>
                  <TableHead>Tên đăng nhập</TableHead><TableHead>Phòng</TableHead><TableHead>Nhóm quyền</TableHead><TableHead>Phòng phụ trách</TableHead>
                  <TableHead>Đăng nhập gần nhất</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-12" />
                </TableRow></TableHeader>
                <TableBody>
                  {rows.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell><div className="font-medium">{a.code}</div><div className="text-muted-foreground text-xs">{a.name}</div></TableCell>
                      <TableCell className="text-sm">{a.dept_name}</TableCell>
                      <TableCell>{a.group_name}</TableCell>
                      <TableCell className="max-w-56 text-sm whitespace-normal">{a.dept_names.join(", ")}</TableCell>
                      <TableCell className="text-sm tabular-nums">{dateTime(a.last_login)}</TableCell>
                      <TableCell>{stateBadge[a.state]}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => openEdit(a)}>Đổi nhóm quyền, phòng phụ trách</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => { setPass(""); setReset(a) }}>Đặt lại mật khẩu</DropdownMenuItem>
                            {a.id !== me?.account_id && <>
                              <DropdownMenuSeparator />
                              {a.state === "locked" || a.state === "temp-locked"
                                ? <DropdownMenuItem onSelect={() => lock(a, false)}>Mở khóa</DropdownMenuItem>
                                : <DropdownMenuItem variant="destructive" onSelect={() => lock(a, true)}>Khóa tài khoản</DropdownMenuItem>}
                            </>}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        }}
      </Loadable>
      <p className="text-muted-foreground text-xs">Mỗi tài khoản gắn với một nhân viên. Nhân viên nghỉ việc thì tài khoản tự khóa.</p>

      <FormDialog open={add} onClose={() => setAdd(false)} title="Thêm tài khoản" saveText="Tạo tài khoản"
        onSave={() => api.createAccount({ employee_id: empId!, group_id: groupId!, dept_ids: needsDepts(chosen) ? deptIds : [], password: pass })}>
        <Field><FieldLabel>Nhân viên</FieldLabel>
          <NativeSelect value={empId ?? ""} onChange={(e) => setEmpId(Number(e.target.value))}>
            {noAccount.map((e) => <NativeSelectOption key={e.id} value={e.id}>{e.code} · {e.name} · {e.dept_name}</NativeSelectOption>)}
          </NativeSelect>
          <FieldDescription>Chỉ hiện nhân viên đang làm, chưa có tài khoản. Tên đăng nhập là mã NV.</FieldDescription>
        </Field>
        <Field><FieldLabel>Nhóm quyền</FieldLabel>
          <NativeSelect value={groupId ?? ""} onChange={(e) => setGroupId(Number(e.target.value))}>{groups.map((g) => <NativeSelectOption key={g.id} value={g.id}>{g.name}</NativeSelectOption>)}</NativeSelect>
        </Field>
        {needsDepts(chosen) && <Field><FieldLabel>Phòng phụ trách</FieldLabel><DeptChecks depts={depts} value={deptIds} onChange={setDeptIds} /></Field>}
        <Field><FieldLabel>Mật khẩu ban đầu</FieldLabel><Input type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />
          <FieldDescription>Ít nhất 8 ký tự, có chữ và số. Người dùng phải đổi ở lần đầu đăng nhập.</FieldDescription></Field>
      </FormDialog>

      <FormDialog open={!!edit} onClose={() => setEdit(undefined)} title={`Tài khoản ${edit?.code ?? ""} · ${edit?.name ?? ""}`}
        onSave={() => api.updateAccount(edit!.id, { group_id: groupId!, dept_ids: needsDepts(chosen) ? deptIds : [] })}>
        <Field><FieldLabel>Nhóm quyền</FieldLabel>
          <NativeSelect value={groupId ?? ""} disabled={edit?.id === me?.account_id} onChange={(e) => setGroupId(Number(e.target.value))}>{groups.map((g) => <NativeSelectOption key={g.id} value={g.id}>{g.name}</NativeSelectOption>)}</NativeSelect>
          {edit?.id === me?.account_id && <FieldDescription>Không tự đổi nhóm quyền của chính mình được.</FieldDescription>}
        </Field>
        {needsDepts(chosen)
          ? <Field><FieldLabel>Phòng phụ trách</FieldLabel><DeptChecks depts={depts} value={deptIds} onChange={setDeptIds} /><FieldDescription>Chỉ thấy và trừ điểm nhân viên các phòng này.</FieldDescription></Field>
          : <p className="text-muted-foreground text-sm">{chosen?.perms.includes("view-all") ? "Nhóm này xem được toàn công ty." : "Nhóm này không cần phòng phụ trách."}</p>}
      </FormDialog>

      <FormDialog open={!!reset} onClose={() => setReset(undefined)} title={`Đặt lại mật khẩu ${reset?.code ?? ""}`} saveText="Đặt lại" onSave={() => api.resetPassword(reset!.id, pass)}>
        <Field><FieldLabel>Mật khẩu tạm</FieldLabel><Input type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />
          <FieldDescription>Người dùng bị đăng xuất, phải đổi mật khẩu ở lần đăng nhập tiếp theo. Tài khoản đang tạm khóa cũng được mở.</FieldDescription></Field>
      </FormDialog>

      <FormDialog open={bulk} onClose={() => setBulk(false)} title="Tạo tài khoản cho tất cả nhân viên chưa có" saveText={`Tạo ${noAccount.length} tài khoản`}
        onSave={async () => { const r = await api.bulkAccounts(pass); toast.success(`Đã tạo ${r.created} tài khoản nhóm Nhân viên`) }}>
        <p className="text-sm">Tạo <b>{noAccount.length}</b> tài khoản nhóm <b>Nhân viên</b> cho những người đang làm chưa có tài khoản. Người đã nghỉ việc được bỏ qua.</p>
        <Field><FieldLabel>Mật khẩu ban đầu dùng chung</FieldLabel><Input type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Ví dụ: Ndt2026a" />
          <FieldDescription>Báo mật khẩu này cho nhân viên. Mỗi người phải đổi mật khẩu riêng ở lần đầu đăng nhập.</FieldDescription></Field>
      </FormDialog>
    </div>
  )
}

function NhomQuyen() {
  const groups = useApi(() => api.groups(), [])
  const perms = useApi(() => api.perms(), [])
  const [add, setAdd] = useState(false)
  const [name, setName] = useState("")
  const [busy, setBusy] = useState<string>()
  const toggle = async (g: Group, p: Perm) => {
    const on = g.perms.includes(p)
    setBusy(`${g.id}-${p}`)
    try {
      await api.saveGroup({ name: g.name, perms: on ? g.perms.filter((x) => x !== p) : [...g.perms, p] }, g.id)
      refresh()
    } catch (x) { toast.error((x as Error).message) } finally { setBusy(undefined) }
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-muted-foreground text-sm">Đánh dấu chức năng mỗi nhóm được dùng. Người dùng thấy thay đổi khi tải lại trang hoặc đăng nhập lại.</p>
        <Button className="ml-auto" onClick={() => { setName(""); setAdd(true) }}><Plus /> Thêm nhóm</Button>
      </div>
      <Loadable q={groups}>
        {(gs) => (
          <div className="bg-card overflow-x-auto rounded-md border">
            <Table>
              <TableHeader className="bg-secondary"><TableRow>
                <TableHead>Chức năng</TableHead>
                {gs.map((g) => <TableHead key={g.id} className="text-center whitespace-normal">{g.name}<div className="text-muted-foreground text-xs font-normal">{g.members} người</div></TableHead>)}
              </TableRow></TableHeader>
              <TableBody>
                {(perms.data ?? []).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.label}</TableCell>
                    {gs.map((g) => (
                      <TableCell key={g.id} className="text-center">
                        {busy === `${g.id}-${p.id}` ? <Spinner className="mx-auto" /> :
                          <Checkbox checked={g.perms.includes(p.id)} disabled={g.key === "admin" || !!busy} onCheckedChange={() => toggle(g, p.id)} aria-label={`${g.name}: ${p.label}`} />}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Loadable>
      <p className="text-muted-foreground text-xs">Nhóm Quản trị viên luôn có đủ mọi quyền. Mọi thay đổi quyền được ghi vào nhật ký.</p>
      <FormDialog open={add} onClose={() => setAdd(false)} title="Thêm nhóm quyền" onSave={() => api.saveGroup({ name, perms: ["self"] })}>
        <Field><FieldLabel>Tên nhóm</FieldLabel><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Tổ trưởng" />
          <FieldDescription>Nhóm mới có sẵn quyền xem điểm của mình; đánh dấu thêm chức năng ở bảng.</FieldDescription></Field>
      </FormDialog>
    </div>
  )
}

function NhatKy() {
  const [act, setAct] = useState("")
  const q = useApi(() => api.logs(act || undefined), [act])
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect value={act} onChange={(e) => setAct(e.target.value)}>
          <NativeSelectOption value="">Tất cả việc</NativeSelectOption>
          {(q.data?.actions ?? []).map((a) => <NativeSelectOption key={a} value={a}>{a}</NativeSelectOption>)}
        </NativeSelect>
        <span className="text-muted-foreground text-sm">Nhật ký chỉ được ghi thêm, không ai sửa hay xóa được. Hiện 500 dòng mới nhất.</span>
      </div>
      <Loadable q={q}>
        {(d) => (
          <div className="bg-card max-h-[600px] overflow-y-auto rounded-md border">
            <Table>
              <TableHeader className="bg-secondary sticky top-0"><TableRow><TableHead className="w-36">Thời điểm</TableHead><TableHead className="w-44">Người làm</TableHead><TableHead className="w-40">Việc</TableHead><TableHead>Nội dung</TableHead></TableRow></TableHeader>
              <TableBody>
                {!d.rows.length && <TableRow><TableCell colSpan={4} className="text-muted-foreground py-8 text-center">Chưa có thao tác nào</TableCell></TableRow>}
                {d.rows.map((l, i) => (
                  <TableRow key={i}>
                    <TableCell className="tabular-nums">{dateTime(l.at)}</TableCell><TableCell>{l.who}</TableCell>
                    <TableCell><Badge variant="outline">{l.action}</Badge></TableCell><TableCell className="whitespace-normal">{l.detail}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Loadable>
    </div>
  )
}

function CaiDatForm({ initial }: { initial: Settings }) {
  const [f, setF] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const num = (k: keyof Settings, label: string, hint?: string, step = "0.5") => (
    <Field><FieldLabel>{label}</FieldLabel>
      <Input type="number" step={step} value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} />
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  )
  const save = async () => {
    setBusy(true); setErr(undefined)
    try { setF(await api.saveSettings(f)); toast.success("Đã lưu cài đặt"); refresh() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Điểm và xếp loại</CardTitle><CardDescription>Áp dụng khi tính bảng điểm mọi tháng.</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-3 gap-3">
          {num("start", "Điểm đầu tháng")}
          {num("good", "Tốt: từ", "điểm trở lên")}
          {num("fair", "Khá: từ", "đến dưới mức Tốt")}
          {num("lien_doi", "Tỷ lệ liên đới", "% điểm của lỗi, trừ Trưởng đơn vị và Tập thể", "1")}
        </CardContent>
        <CardFooter className="text-muted-foreground text-xs">Dưới {fmt(f.fair)} điểm: Cần nhắc nhở. Áp dụng cho cả điểm ATĐ, HTNV và điểm Tập thể.</CardFooter>
      </Card>
      <Card>
        <CardHeader><CardTitle>Bảo mật đăng nhập</CardTitle><CardDescription>Áp dụng cho mọi tài khoản.</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-3 gap-3">
          {num("max_fail", "Khóa khi sai", "lần liên tiếp", "1")}
          {num("lock_min", "Thời gian khóa", "phút", "1")}
          {num("idle_min", "Tự đăng xuất sau", "phút không thao tác", "1")}
        </CardContent>
        <CardFooter className="text-muted-foreground text-xs">Mật khẩu: ít nhất 8 ký tự, có cả chữ và số.</CardFooter>
      </Card>
      {err && <Alert variant="destructive" className="lg:col-span-2"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
      <div className="lg:col-span-2"><Button disabled={busy} onClick={save}>{busy && <Spinner />} Lưu cài đặt</Button></div>
    </div>
  )
}

function CaiDat() {
  const q = useApi(() => api.settings(), [])
  return <Loadable q={q} rows={3}>{(s) => <CaiDatForm initial={s} />}</Loadable>
}

export function QuanTri(_: ScreenProps) {
  const users = useCan("users")
  const log = useCan("log")
  return (
    <>
      <h2 className="font-heading text-primary text-xl font-bold">Quản trị hệ thống</h2>
      <Tabs defaultValue={users ? "nd" : "nk"}>
        <TabsList>
          {users && <TabsTrigger value="nd">Người dùng</TabsTrigger>}
          {users && <TabsTrigger value="nq">Nhóm quyền</TabsTrigger>}
          {log && <TabsTrigger value="nk">Nhật ký thao tác</TabsTrigger>}
          {users && <TabsTrigger value="cd">Cài đặt</TabsTrigger>}
        </TabsList>
        {users && <TabsContent value="nd"><NguoiDung /></TabsContent>}
        {users && <TabsContent value="nq"><NhomQuyen /></TabsContent>}
        {log && <TabsContent value="nk"><NhatKy /></TabsContent>}
        {users && <TabsContent value="cd"><CaiDat /></TabsContent>}
      </Tabs>
    </>
  )
}
