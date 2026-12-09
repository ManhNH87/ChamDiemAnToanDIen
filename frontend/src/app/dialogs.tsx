import { useState, type ReactNode } from "react"
import { toast } from "sonner"
import { AlertTriangle, Camera, Download, FileSpreadsheet, Upload } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { depts, TODAY, type Deduction } from "./mock"
import { deptName, empOf, fmt, isLocked, log, monthOf, set, useStore } from "./store"

const toIso = (dmy: string) => dmy.split("/").reverse().join("-")
const toDmy = (iso: string) => iso.split("-").reverse().join("/")

/** Hộp thoại Trừ điểm dùng chung, mở bằng set({ tru: { empId } }) */
export function TruDiemDialog() {
  const s = useStore()
  const open = !!s.tru
  const first = s.tru?.empId ? empOf(s.tru.empId) : undefined
  const [deptId, setDeptId] = useState("")
  const [empId, setEmpId] = useState("")
  const [code, setCode] = useState("")
  const [date, setDate] = useState(toIso(TODAY))
  const [note, setNote] = useState("")
  const [confirmDup, setConfirmDup] = useState(false)
  const [lastKey, setLastKey] = useState<string>()

  // Đặt lại form mỗi lần mở
  const key = open ? `${s.tru?.empId ?? ""}` : undefined
  if (key !== lastKey) {
    setLastKey(key)
    setDeptId(first?.deptId ?? "vh"); setEmpId(first?.id ?? ""); setCode(""); setDate(toIso(TODAY)); setNote(""); setConfirmDup(false)
  }

  const emps = s.employees.filter((e) => e.deptId === deptId && e.active)
  const crits = s.criteria.filter((c) => c.deptId === deptId && c.active)
  const crit = crits.find((c) => c.code === code)
  const future = date > toIso(TODAY)
  const dup = s.deductions.some((d) => d.empId === empId && d.code === code && d.date === toDmy(date) && d.status === "active")
  const ok = empId && crit && date && !future && (!dup || confirmDup)

  const save = () => {
    const e = empOf(empId)!
    const row: Deduction = {
      id: `N${Date.now()}`, empId, deptId, code: crit!.code, content: crit!.content, points: crit!.points,
      date: toDmy(date), note: note || undefined, by: "Trần Thị Hoa", status: "active",
    }
    set((st) => ({ deductions: [row, ...st.deductions], tru: undefined }))
    log("Trừ điểm", `${e.id} – ${crit!.code} – ${fmt(crit!.points)} điểm`)
    toast.success(`Đã trừ ${fmt(crit!.points)} điểm của ${e.name}`)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && set({ tru: undefined })}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Trừ điểm</DialogTitle>
          <DialogDescription>Trừ là tính ngay. Nhân viên sẽ thấy lượt trừ và có thể phản hồi.</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel>Phòng ban</FieldLabel>
              <NativeSelect value={deptId} onChange={(e) => { setDeptId(e.target.value); setEmpId(""); setCode("") }}>
                {depts.map((d) => <NativeSelectOption key={d.id} value={d.id}>{d.name}</NativeSelectOption>)}
              </NativeSelect>
              <FieldDescription>Quản lý chỉ thấy phòng mình phụ trách.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Nhân viên</FieldLabel>
              <NativeSelect value={empId} onChange={(e) => setEmpId(e.target.value)}>
                <NativeSelectOption value="">Chọn nhân viên</NativeSelectOption>
                {emps.map((e) => <NativeSelectOption key={e.id} value={e.id}>{e.id} – {e.name}</NativeSelectOption>)}
              </NativeSelect>
              <FieldDescription>Người đã nghỉ việc không có trong danh sách.</FieldDescription>
            </Field>
          </div>
          <Field>
            <FieldLabel>Tiêu chí vi phạm</FieldLabel>
            <NativeSelect value={code} onChange={(e) => setCode(e.target.value)}>
              <NativeSelectOption value="">Chọn tiêu chí của {deptName(deptId)}</NativeSelectOption>
              {[...new Set(crits.map((c) => c.group))].map((g) => (
                <NativeSelectOptGroup key={g} label={g}>
                  {crits.filter((c) => c.group === g).map((c) => (
                    <NativeSelectOption key={c.code} value={c.code}>{c.code} · {c.content} (−{fmt(c.points)})</NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ))}
            </NativeSelect>
            {crit && <FieldDescription>Số điểm trừ: <b className="text-foreground">{fmt(crit.points)} điểm</b></FieldDescription>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field data-invalid={future || undefined}>
              <FieldLabel>Ngày vi phạm</FieldLabel>
              <Input type="date" value={date} max={toIso(TODAY)} onChange={(e) => setDate(e.target.value)} />
              {future && <FieldError>Ngày vi phạm không được sau hôm nay.</FieldError>}
            </Field>
            <Field>
              <FieldLabel>Ảnh bằng chứng</FieldLabel>
              <Button variant="outline" type="button" onClick={() => toast.info("Chọn ảnh từ máy (minh họa)")}><Camera /> Chọn ảnh</Button>
              <FieldDescription>Không bắt buộc.</FieldDescription>
            </Field>
          </div>
          <Field>
            <FieldLabel>Ghi chú</FieldLabel>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: Thao tác cầu dao tủ 6kV không đeo găng" />
          </Field>
          {dup && (
            <Alert className="border-amber-300">
              <AlertTriangle />
              <AlertTitle>Đã có lượt trừ giống hệt</AlertTitle>
              <AlertDescription>
                Nhân viên này đã bị trừ cùng tiêu chí trong cùng ngày.
                <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={confirmDup} onChange={(e) => setConfirmDup(e.target.checked)} /> Tôi chắc chắn, vẫn lưu</label>
              </AlertDescription>
            </Alert>
          )}
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={() => set({ tru: undefined })}>Đóng</Button>
          <Button disabled={!ok} onClick={save}>Trừ điểm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Hủy lượt trừ: cần lý do; tháng đã khóa thì chỉ quản trị viên */
export function CancelDialog({ d, onClose }: { d?: Deduction; onClose: () => void }) {
  const [reason, setReason] = useState("")
  if (!d) return null
  const e = empOf(d.empId)!
  const locked = isLocked(monthOf(d.date))
  const save = () => {
    set((s) => ({ deductions: s.deductions.map((x) => (x.id === d.id ? { ...x, status: "cancelled", cancelReason: reason, cancelledBy: "Trần Thị Hoa" } : x)) }))
    log("Hủy lượt trừ", `${e.id} – ${d.code}: ${reason}`)
    toast.success(`Đã hủy, ${e.name} được cộng lại ${fmt(d.points)} điểm`)
    setReason(""); onClose()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hủy lượt trừ</DialogTitle>
          <DialogDescription>{e.name} · {d.code} · −{fmt(d.points)} điểm · ngày {d.date}</DialogDescription>
        </DialogHeader>
        {locked && (
          <Alert className="border-amber-300">
            <AlertTriangle />
            <AlertTitle>Tháng {monthOf(d.date)} đã khóa</AlertTitle>
            <AlertDescription>Quản lý phòng không hủy được. Bạn đang hủy với quyền quản trị viên, việc này được ghi vào nhật ký.</AlertDescription>
          </Alert>
        )}
        <Field>
          <FieldLabel>Lý do hủy</FieldLabel>
          <Textarea rows={2} value={reason} onChange={(ev) => setReason(ev.target.value)} placeholder="Ví dụ: Ghi nhầm người" />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
          <Button variant="destructive" disabled={!reason.trim()} onClick={save}>Hủy lượt trừ</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Quản lý trả lời phản hồi: giữ nguyên (kèm lý do) hoặc hủy lượt trừ */
export function ReplyDialog({ d, onClose }: { d?: Deduction; onClose: () => void }) {
  const [choice, setChoice] = useState<"keep" | "cancel">("keep")
  const [reason, setReason] = useState("")
  if (!d?.feedback) return null
  const e = empOf(d.empId)!
  const save = () => {
    set((s) => ({
      deductions: s.deductions.map((x) => x.id !== d.id ? x : {
        ...x, feedback: { ...x.feedback!, reply: choice, replyReason: reason, repliedBy: "Trần Thị Hoa" },
        ...(choice === "cancel" ? { status: "cancelled" as const, cancelReason: reason, cancelledBy: "Trần Thị Hoa" } : {}),
      }),
    }))
    log("Trả lời phản hồi", `${e.id} – ${d.code}: ${choice === "keep" ? "Giữ nguyên" : "Hủy lượt trừ"}`)
    toast.success(choice === "keep" ? "Đã trả lời: giữ nguyên" : `Đã hủy, ${e.name} được cộng lại ${fmt(d.points)} điểm`)
    setReason(""); onClose()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Trả lời phản hồi</DialogTitle>
          <DialogDescription>{e.name} · {d.code} · −{fmt(d.points)} điểm · ngày {d.date}</DialogDescription>
        </DialogHeader>
        <div className="bg-muted rounded-lg p-3 text-sm">
          <div className="text-muted-foreground mb-1 text-xs">Nhân viên viết lúc {d.feedback.sentAt}</div>
          {d.feedback.text}
        </div>
        <FieldGroup>
          <RadioGroup value={choice} onValueChange={(v) => setChoice(v as "keep" | "cancel")}>
            <label className="flex items-center gap-2"><RadioGroupItem value="keep" /> Giữ nguyên lượt trừ</label>
            <label className="flex items-center gap-2"><RadioGroupItem value="cancel" /> Hủy lượt trừ, cộng lại {fmt(d.points)} điểm</label>
          </RadioGroup>
          <Field>
            <FieldLabel>Lý do</FieldLabel>
            <Textarea rows={2} value={reason} onChange={(ev) => setReason(ev.target.value)} />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
          <Button disabled={!reason.trim()} onClick={save}>Gửi trả lời</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Nhân viên gửi phản hồi cho một lượt bị trừ */
export function FeedbackDialog({ d, onClose }: { d?: Deduction; onClose: () => void }) {
  const [text, setText] = useState("")
  if (!d) return null
  const save = () => {
    set((s) => ({ deductions: s.deductions.map((x) => (x.id === d.id ? { ...x, feedback: { text, sentAt: `${TODAY} 10:00` } } : x)) }))
    toast.success("Đã gửi phản hồi, quản lý sẽ trả lời")
    setText(""); onClose()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Phản hồi lượt bị trừ</DialogTitle>
          <DialogDescription>{d.code} · {d.content} · −{fmt(d.points)} điểm · ngày {d.date}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>Nội dung phản hồi</FieldLabel>
          <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Trình bày lý do, ví dụ: hôm đó em có giấy nghỉ phép" />
          <FieldDescription>Mỗi lượt trừ chỉ gửi được một lần, trong tháng của lượt trừ.</FieldDescription>
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
          <Button disabled={!text.trim()} onClick={save}>Gửi phản hồi</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Nhập Excel (minh họa): chọn file, xem kết quả ghi đè và dòng lỗi */
export function ImportDialog({ open, onClose, title, cols, result, extra }: {
  open: boolean; onClose: () => void; title: string; cols: string; result: string[]; extra?: ReactNode
}) {
  const [done, setDone] = useState(false)
  const close = () => { setDone(false); onClose() }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>File Excel gồm các cột: {cols}. Dòng trùng mã sẽ được ghi đè bằng nội dung mới.</DialogDescription>
        </DialogHeader>
        {extra}
        {!done ? (
          <button type="button" onClick={() => setDone(true)}
            className="hover:bg-muted flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-sm">
            <Upload className="text-muted-foreground size-6" />
            Bấm để chọn file Excel (minh họa)
          </button>
        ) : (
          <Alert>
            <FileSpreadsheet />
            <AlertTitle>{result[0]}</AlertTitle>
            <AlertDescription><ul className="list-disc pl-4">{result.slice(1).map((r) => <li key={r}>{r}</li>)}</ul></AlertDescription>
          </Alert>
        )}
        <DialogFooter className="sm:justify-between">
          <Button variant="ghost" onClick={() => toast.info("Đã tải file mẫu trống (minh họa)")}><Download /> Tải file mẫu</Button>
          <Button onClick={close}>{done ? "Xong" : "Đóng"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Nút xuất Excel: theo bộ lọc đang xem hoặc toàn bộ */
export function ExportButton({ filterText }: { filterText: string }) {
  const s = useStore()
  const go = (what: string) => toast.success(`Đã tạo file Excel ${what} – 2 trang: Tổng hợp, Chi tiết (minh họa)`)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="outline"><FileSpreadsheet /> Xuất Excel</Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Tháng {s.month}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => go(`theo bộ lọc (${filterText})`)}>Theo bộ lọc đang xem<span className="text-muted-foreground ml-auto text-xs">{filterText}</span></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => go("toàn bộ công ty")}>Toàn bộ công ty</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Đổi mật khẩu: tối thiểu 8 ký tự, có cả chữ và số */
export function PasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [p1, setP1] = useState("")
  const [p2, setP2] = useState("")
  const weak = p1.length > 0 && (p1.length < 8 || !/[a-zA-Z]/.test(p1) || !/\d/.test(p1))
  const diff = p2.length > 0 && p1 !== p2
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>Đổi mật khẩu</DialogTitle></DialogHeader>
        <PasswordFields p1={p1} p2={p2} setP1={setP1} setP2={setP2} weak={weak} diff={diff} withOld />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
          <Button disabled={!p1 || weak || diff || !p2} onClick={() => { toast.success("Đã đổi mật khẩu"); setP1(""); setP2(""); onClose() }}>Lưu</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function PasswordFields({ p1, p2, setP1, setP2, weak, diff, withOld }: {
  p1: string; p2: string; setP1: (v: string) => void; setP2: (v: string) => void; weak: boolean; diff: boolean; withOld?: boolean
}) {
  return (
    <FieldGroup>
      {withOld && <Field><FieldLabel>Mật khẩu hiện tại</FieldLabel><Input type="password" /></Field>}
      <Field data-invalid={weak || undefined}>
        <FieldLabel>Mật khẩu mới</FieldLabel>
        <Input type="password" value={p1} onChange={(e) => setP1(e.target.value)} />
        {weak ? <FieldError>Cần ít nhất 8 ký tự, có cả chữ và số.</FieldError> : <FieldDescription>Ít nhất 8 ký tự, có cả chữ và số.</FieldDescription>}
      </Field>
      <Field data-invalid={diff || undefined}>
        <FieldLabel>Nhập lại mật khẩu mới</FieldLabel>
        <Input type="password" value={p2} onChange={(e) => setP2(e.target.value)} />
        {diff && <FieldError>Hai lần nhập không khớp.</FieldError>}
      </Field>
    </FieldGroup>
  )
}

/** Hộp thoại form đơn giản dùng cho thêm/sửa nhân viên, tiêu chí, tài khoản, nhóm */
export function FormDialog({ open, onClose, title, children, saveText = "Lưu", onSave }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; saveText?: string; onSave?: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <FieldGroup>{children}</FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
          <Button onClick={() => { onSave?.(); toast.success("Đã lưu (minh họa)"); onClose() }}>{saveText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function DeptSelect({ value, onChange, all }: { value: string; onChange: (v: string) => void; all?: boolean }) {
  return (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value)}>
      {all && <NativeSelectOption value="all">Tất cả phòng ban</NativeSelectOption>}
      {depts.map((d) => <NativeSelectOption key={d.id} value={d.id}>{d.name}</NativeSelectOption>)}
    </NativeSelect>
  )
}
