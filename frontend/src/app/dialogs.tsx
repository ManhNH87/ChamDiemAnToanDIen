import { useEffect, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { AlertTriangle, Camera, Download, FileSpreadsheet, Upload, X } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { api, ApiError, type Criterion, type Deduction, type Dept, type Employee, type ImportResult } from "./api"
import { PasswordFields, passwordOk } from "./session"
import { dmy, fmt, refresh, set, useApi, useStore } from "./store"

export function useDepts() {
  return useApi<Dept[]>(() => api.depts(), [])
}

export function DeptSelect({ value, onChange, all, depts }: { value: number | "all"; onChange: (v: number | "all") => void; all?: boolean; depts?: Dept[] }) {
  const q = useDepts()
  const list = depts ?? q.data ?? []
  return (
    <NativeSelect value={String(value)} onChange={(e) => onChange(e.target.value === "all" ? "all" : Number(e.target.value))}>
      {all && <NativeSelectOption value="all">Tất cả phòng ban</NativeSelectOption>}
      {!all && !list.length && <NativeSelectOption value="">Chưa có phòng ban</NativeSelectOption>}
      {list.map((d) => <NativeSelectOption key={d.id} value={String(d.id)}>{d.name}</NativeSelectOption>)}
    </NativeSelect>
  )
}

/** Hộp thoại Trừ điểm dùng chung, mở bằng set({ tru: { empId } }) */
export function TruDiemDialog() {
  const s = useStore()
  const open = !!s.tru
  const [meta, setMeta] = useState<{ today: string }>()
  const [depts, setDepts] = useState<Dept[]>([])
  const [emps, setEmps] = useState<Employee[]>([])
  const [crits, setCrits] = useState<Criterion[]>([])
  const [deptId, setDeptId] = useState<number>()
  const [empId, setEmpId] = useState<number>()
  const [critId, setCritId] = useState<number>()
  const [date, setDate] = useState("")
  const [note, setNote] = useState("")
  const [photo, setPhoto] = useState<File | null>(null)
  const [dup, setDup] = useState(false)
  const [confirmDup, setConfirmDup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const fileRef = useRef<HTMLInputElement>(null)

  // Mở hộp thoại: tải phòng, nhân viên đang làm, đặt lại form
  useEffect(() => {
    if (!open) return
    setErr(undefined); setCritId(undefined); setNote(""); setPhoto(null); setDup(false); setConfirmDup(false)
    Promise.all([api.meta(), api.depts(), api.employees()]).then(([m, d, e]) => {
      setMeta(m); setDate(m.today); setDepts(d); setEmps(e)
      const pre = e.find((x) => x.id === s.tru?.empId)
      setDeptId(pre?.dept_id ?? (s.deptId !== "all" ? s.deptId : d[0]?.id)); setEmpId(pre?.id)
    }).catch((x: Error) => setErr(x.message))
  }, [open, s.tru?.empId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || !deptId) { setCrits([]); return }
    api.criteria(deptId).then((c) => setCrits(c.filter((x) => x.active))).catch((x: Error) => setErr(x.message))
  }, [open, deptId])

  const deptEmps = emps.filter((e) => e.dept_id === deptId)
  const crit = crits.find((c) => c.id === critId)
  const future = !!meta && date > meta.today
  const ok = empId && crit && date && !future && (!dup || confirmDup) && !busy

  const close = () => set({ tru: undefined })
  const save = async () => {
    setBusy(true); setErr(undefined)
    try {
      await api.deduct({ employee_id: empId!, criterion_id: critId!, date, note, confirm_duplicate: confirmDup, photo })
      const e = emps.find((x) => x.id === empId)!
      toast.success(`Đã trừ ${fmt(crit!.points)} điểm của ${e.name}`)
      close(); refresh()
    } catch (x) {
      if (x instanceof ApiError && x.status === 409) setDup(true)
      else setErr((x as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Trừ điểm</DialogTitle>
          <DialogDescription>Trừ là tính ngay vào điểm tháng của ngày vi phạm.</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel>Phòng ban</FieldLabel>
              <DeptSelect depts={depts} value={deptId ?? "all"} onChange={(v) => { setDeptId(v as number); setEmpId(undefined); setCritId(undefined); setDup(false) }} />
            </Field>
            <Field>
              <FieldLabel>Nhân viên</FieldLabel>
              <NativeSelect value={empId ?? ""} onChange={(e) => { setEmpId(Number(e.target.value) || undefined); setDup(false) }}>
                <NativeSelectOption value="">Chọn nhân viên</NativeSelectOption>
                {deptEmps.map((e) => <NativeSelectOption key={e.id} value={e.id}>{e.code} – {e.name}</NativeSelectOption>)}
              </NativeSelect>
              <FieldDescription>Người đã nghỉ việc không có trong danh sách.</FieldDescription>
            </Field>
          </div>
          <Field>
            <FieldLabel>Tiêu chí vi phạm</FieldLabel>
            <NativeSelect value={critId ?? ""} onChange={(e) => { setCritId(Number(e.target.value) || undefined); setDup(false) }}>
              <NativeSelectOption value="">{crits.length ? "Chọn tiêu chí" : "Phòng này chưa có tiêu chí"}</NativeSelectOption>
              {[...new Set(crits.map((c) => c.group))].map((g) => (
                <NativeSelectOptGroup key={g} label={g || "Khác"}>
                  {crits.filter((c) => c.group === g).map((c) => (
                    <NativeSelectOption key={c.id} value={c.id}>{c.code} · {c.content} (−{fmt(c.points)})</NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ))}
            </NativeSelect>
            {crit && <FieldDescription>Số điểm trừ: <b className="text-foreground">{fmt(crit.points)} điểm</b></FieldDescription>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field data-invalid={future || undefined}>
              <FieldLabel>Ngày vi phạm</FieldLabel>
              <Input type="date" value={date} max={meta?.today} onChange={(e) => { setDate(e.target.value); setDup(false) }} />
              {future && <FieldError>Ngày vi phạm không được sau hôm nay.</FieldError>}
            </Field>
            <Field>
              <FieldLabel>Ảnh bằng chứng</FieldLabel>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
              {photo ? (
                <div className="flex items-center gap-1 text-sm"><Camera className="size-4 shrink-0" /><span className="truncate">{photo.name}</span>
                  <Button size="icon" variant="ghost" aria-label="Bỏ ảnh" onClick={() => { setPhoto(null); if (fileRef.current) fileRef.current.value = "" }}><X /></Button></div>
              ) : <Button variant="outline" type="button" onClick={() => fileRef.current?.click()}><Camera /> Chọn ảnh</Button>}
              <FieldDescription>Không bắt buộc, tối đa 10 MB.</FieldDescription>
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
                Nhân viên này đã bị trừ cùng tiêu chí trong ngày {dmy(date)}.
                <label className="mt-2 flex items-center gap-2"><Checkbox checked={confirmDup} onCheckedChange={(v) => setConfirmDup(v === true)} /> Tôi chắc chắn, vẫn lưu</label>
              </AlertDescription>
            </Alert>
          )}
          {err && <Alert variant="destructive"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={close}>Đóng</Button>
          <Button disabled={!ok} onClick={save}>{busy && <Spinner />} Trừ điểm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Hủy lượt trừ: cần lý do; tháng đã khóa thì báo rõ */
export function CancelDialog({ d, onClose }: { d?: Deduction; onClose: () => void }) {
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  if (!d) return null
  const close = () => { setReason(""); setErr(undefined); onClose() }
  const save = async () => {
    setBusy(true); setErr(undefined)
    try {
      await api.cancel(d.id, reason)
      toast.success(`Đã hủy, ${d.employee_name} được cộng lại ${fmt(d.points)} điểm`)
      close(); refresh()
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hủy lượt trừ</DialogTitle>
          <DialogDescription>{d.employee_name} · {d.code} · −{fmt(d.points)} điểm · ngày {dmy(d.date)}</DialogDescription>
        </DialogHeader>
        {d.locked && (
          <Alert className="border-amber-300">
            <AlertTriangle />
            <AlertTitle>Tháng đã khóa</AlertTitle>
            <AlertDescription>Bạn đang hủy với quyền quản trị viên. Điểm của tháng đó sẽ thay đổi.</AlertDescription>
          </Alert>
        )}
        <Field>
          <FieldLabel>Lý do hủy</FieldLabel>
          <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: Ghi nhầm người" />
        </Field>
        {err && <Alert variant="destructive"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
        <DialogFooter>
          <Button variant="outline" onClick={close}>Đóng</Button>
          <Button variant="destructive" disabled={!reason.trim() || busy} onClick={save}>{busy && <Spinner />} Hủy lượt trừ</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Nhập Excel: chọn file, gửi lên, hiện số dòng thêm/ghi đè và dòng lỗi */
export function ImportDialog({ open, onClose, title, cols, template, upload, extra }: {
  open: boolean; onClose: () => void; title: string; cols: string; template: string
  upload: (f: File) => Promise<ImportResult>; extra?: ReactNode
}) {
  const [res, setRes] = useState<ImportResult>()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const ref = useRef<HTMLInputElement>(null)
  const close = () => { setRes(undefined); setErr(undefined); onClose() }
  const pick = async (f?: File) => {
    if (!f) return
    setBusy(true); setErr(undefined); setRes(undefined)
    try { setRes(await upload(f)); refresh() } catch (x) { setErr((x as Error).message) } finally { setBusy(false); if (ref.current) ref.current.value = "" }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>File Excel (.xlsx), dòng đầu là tiêu đề, gồm các cột: {cols}. Dòng trùng mã sẽ được ghi đè bằng nội dung mới; dòng lỗi được bỏ qua.</DialogDescription>
        </DialogHeader>
        {extra}
        <input ref={ref} type="file" accept=".xlsx" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        <button type="button" disabled={busy} onClick={() => ref.current?.click()}
          className="hover:bg-muted flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-sm disabled:opacity-60">
          {busy ? <Spinner className="size-6" /> : <Upload className="text-muted-foreground size-6" />}
          {busy ? "Đang đọc file..." : res ? "Chọn file khác" : "Bấm để chọn file Excel"}
        </button>
        {res && (
          <Alert>
            <FileSpreadsheet />
            <AlertTitle>Đã nhận {res.added + res.updated} dòng: thêm mới {res.added}, ghi đè {res.updated}</AlertTitle>
            {res.errors.length > 0 && <AlertDescription><div>Bỏ qua {res.errors.length} dòng lỗi:</div><ul className="list-disc pl-4">{res.errors.map((r) => <li key={r}>{r}</li>)}</ul></AlertDescription>}
          </Alert>
        )}
        {err && <Alert variant="destructive"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
        <DialogFooter className="sm:justify-between">
          <Button variant="ghost" asChild><a href={template} download><Download /> Tải file mẫu</a></Button>
          <Button onClick={close}>{res ? "Xong" : "Đóng"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Hộp thoại form: onSave trả lỗi thì hiện lỗi, không đóng */
export function FormDialog({ open, onClose, title, children, saveText = "Lưu", onSave }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; saveText?: string; onSave: () => Promise<unknown>
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const close = () => { setErr(undefined); onClose() }
  const save = async () => {
    setBusy(true); setErr(undefined)
    try { await onSave(); toast.success("Đã lưu"); close(); refresh() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <FieldGroup>{children}</FieldGroup>
        {err && <Alert variant="destructive"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
        <DialogFooter>
          <Button variant="outline" onClick={close}>Đóng</Button>
          <Button disabled={busy} onClick={save}>{busy && <Spinner />} {saveText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Nhân viên gửi phản hồi cho một lượt bị trừ (mỗi lượt một lần) */
export function FeedbackDialog({ d, onClose }: { d?: Deduction; onClose: () => void }) {
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  if (!d) return null
  const close = () => { setText(""); setErr(undefined); onClose() }
  const save = async () => {
    setBusy(true); setErr(undefined)
    try { await api.feedback(d.id, text); toast.success("Đã gửi phản hồi, quản lý sẽ trả lời"); close(); refresh() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Phản hồi lượt bị trừ</DialogTitle>
          <DialogDescription>{d.code} · {d.content} · −{fmt(d.points)} điểm · ngày {dmy(d.date)}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>Nội dung phản hồi</FieldLabel>
          <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ví dụ: Hôm đó tôi có đeo găng, xin xem lại" />
          <FieldDescription>Mỗi lượt chỉ gửi được một lần, trong tháng của lượt trừ.</FieldDescription>
        </Field>
        {err && <Alert variant="destructive"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
        <DialogFooter>
          <Button variant="outline" onClick={close}>Đóng</Button>
          <Button disabled={!text.trim() || busy} onClick={save}>{busy && <Spinner />} Gửi phản hồi</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Quản lý trả lời phản hồi: Giữ nguyên (kèm lý do) hoặc Hủy lượt trừ */
export function ReplyDialog({ d, onClose }: { d?: Deduction; onClose: () => void }) {
  const [choice, setChoice] = useState<"keep" | "cancel">("keep")
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  if (!d || !d.feedback) return null
  const close = () => { setChoice("keep"); setReason(""); setErr(undefined); onClose() }
  const save = async () => {
    setBusy(true); setErr(undefined)
    try {
      await api.reply(d.id, choice, reason)
      toast.success(choice === "cancel" ? `Đã hủy lượt trừ, ${d.employee_name} được cộng lại ${fmt(d.points)} điểm` : "Đã trả lời: giữ nguyên lượt trừ")
      close(); refresh()
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Trả lời phản hồi</DialogTitle>
          <DialogDescription>{d.employee_name} · {d.code} · −{fmt(d.points)} điểm · ngày {dmy(d.date)}</DialogDescription>
        </DialogHeader>
        <div className="bg-muted rounded-md p-3 text-sm">“{d.feedback.text}”</div>
        <div className="grid grid-cols-2 gap-2">
          {(["keep", "cancel"] as const).map((c) => (
            <Button key={c} type="button" variant={choice === c ? (c === "cancel" ? "destructive" : "default") : "outline"} onClick={() => setChoice(c)}>
              {c === "keep" ? "Giữ nguyên" : "Hủy lượt trừ"}
            </Button>
          ))}
        </div>
        <Field>
          <FieldLabel>Lý do</FieldLabel>
          <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={choice === "keep" ? "Ví dụ: Có ảnh chụp vi phạm" : "Ví dụ: Xem lại camera, có đeo găng"} />
          <FieldDescription>Nhân viên sẽ thấy lý do này.{choice === "cancel" && ` Điểm được cộng lại ${fmt(d.points)}.`}</FieldDescription>
        </Field>
        {err && <Alert variant="destructive"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
        <DialogFooter>
          <Button variant="outline" onClick={close}>Đóng</Button>
          <Button disabled={!reason.trim() || busy} onClick={save}>{busy && <Spinner />} Gửi trả lời</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Đổi mật khẩu khi đang dùng: phải nhập mật khẩu hiện tại */
export function PasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [old, setOld] = useState("")
  const [p1, setP1] = useState("")
  const [p2, setP2] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const close = () => { setOld(""); setP1(""); setP2(""); setErr(undefined); onClose() }
  const save = async () => {
    setBusy(true); setErr(undefined)
    try { await api.changePassword(old, p1); toast.success("Đã đổi mật khẩu"); close() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Đổi mật khẩu</DialogTitle></DialogHeader>
        <FieldGroup>
          <Field><FieldLabel>Mật khẩu hiện tại</FieldLabel><Input type="password" autoComplete="current-password" value={old} onChange={(e) => setOld(e.target.value)} /></Field>
          <PasswordFields p1={p1} p2={p2} setP1={setP1} setP2={setP2} />
        </FieldGroup>
        {err && <Alert variant="destructive"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
        <DialogFooter>
          <Button variant="outline" onClick={close}>Đóng</Button>
          <Button disabled={!old || !passwordOk(p1, p2) || busy} onClick={save}>{busy && <Spinner />} Đổi mật khẩu</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
