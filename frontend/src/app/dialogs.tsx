import { useEffect, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { AlertTriangle, Camera, Download, FileSpreadsheet, Info, Search, Upload, X } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { api, ApiError, type Criterion, type Deduction, type Dept, type Employee, type ImportResult, type Preview } from "./api"
import { PasswordFields, passwordOk } from "./session"
import { dmy, fmt, LD_LABEL, neg, pts, refresh, RULE_LABEL, SCOPE_LABEL, set, useApi, useStore } from "./store"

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
  const [pickedId, setPickedId] = useState<number>()
  const [kept, setKept] = useState(false) // người trừ đổi lại lần lũy tiến đã chọn
  const [search, setSearch] = useState("")
  const [pv, setPv] = useState<Preview>()
  const [date, setDate] = useState("")
  const [note, setNote] = useState("")
  const [photo, setPhoto] = useState<File | null>(null)
  const [lead, setLead] = useState(false)
  const [col, setCol] = useState(false)
  const [custom, setCustom] = useState("")
  const [bbNo, setBbNo] = useState("")
  const [bbText, setBbText] = useState("")
  const [months, setMonths] = useState(3)
  const [dup, setDup] = useState(false)
  const [confirmDup, setConfirmDup] = useState(false)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const fileRef = useRef<HTMLInputElement>(null)

  const resetCrit = () => { setKept(false); setLead(false); setCol(false); setCustom(""); setBbNo(""); setBbText(""); setMonths(3); setDup(false); setTried(false) }

  // Mở hộp thoại: tải phòng, nhân viên đang làm, đặt lại form
  useEffect(() => {
    if (!open) return
    setErr(undefined); setPickedId(undefined); setSearch(""); setNote(""); setPhoto(null); setConfirmDup(false); setPv(undefined); resetCrit()
    Promise.all([api.meta(), api.depts(), api.employees()]).then(([m, d, e]) => {
      setMeta(m); setDate(m.today); setDepts(d); setEmps(e)
      const pre = e.find((x) => x.id === s.tru?.empId)
      setDeptId(pre?.dept_id ?? (s.deptId !== "all" ? s.deptId : d[0]?.id)); setEmpId(pre?.id)
    }).catch((x: Error) => setErr(x.message))
  }, [open, s.tru?.empId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || !deptId) { setCrits([]); return }
    api.criteriaForDeduct(deptId).then(setCrits).catch((x: Error) => setErr(x.message))
  }, [open, deptId])

  const picked = crits.find((c) => c.id === pickedId)
  const unitOnly = !!picked?.unit_only
  // Thông tin liên đới, gợi ý lũy tiến cho tiêu chí đã chọn
  useEffect(() => {
    setPv(undefined)
    if (!open || !picked || !date || (!unitOnly && !empId) || !deptId) return
    let live = true
    api.preview({ criterion_id: picked.id, date, ...(unitOnly ? { dept_id: deptId } : { employee_id: empId }) })
      .then((p) => { if (live) setPv(p) }).catch((x: Error) => { if (live) setErr(x.message) })
    return () => { live = false }
  }, [open, picked?.id, empId, deptId, date, unitOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  const auto = !kept && pv?.progressive ? pv.progressive.criterion : undefined
  const crit = auto ?? picked
  const isCustom = crit?.rule === "CUSTOM_SCORE_10_100"
  const isCut = crit?.rule === "SUSPEND_HTNV_3_6_MONTHS"
  const n = Number(custom.replace(",", "."))
  const customErr = isCustom && (!custom.trim() || !(n >= 10 && n <= 100)) ? "Điểm từ 10 đến 100." : ""
  const bbErr = isCustom && (!bbNo.trim() || !bbText.trim()) ? "Phải ghi số biên bản và nội dung biên bản." : ""
  const atd = crit ? (isCustom ? (customErr ? 0 : n) : crit.atd) : 0
  const htnv = crit ? (isCustom ? (customErr ? 0 : n) : crit.htnv) : 0
  const rate = (pv?.rate ?? 50) / 100
  const part = (x: number) => Math.round(x * rate * 100) / 100
  const head = pv?.head
  const headIsMe = !!head && head.id === empId
  const useLead = !!crit && !unitOnly && crit.lead_allowed && !!head && !headIsMe && (crit.ld_mode === "MANDATORY" || lead)
  const useCol = !!crit && !unitOnly && (crit.ld_mode === "MANDATORY" || (crit.ld_mode === "OPTIONAL" && col))
  const emp = emps.find((x) => x.id === empId)
  const deptEmps = emps.filter((e) => e.dept_id === deptId)
  const future = !!meta && date > meta.today
  const ok = crit && date && (unitOnly ? !!head : !!empId) && !future && (!dup || confirmDup) && !busy

  const q = search.trim().toLowerCase()
  const shown = crits.filter((c) => !q || c.id === pickedId || `${c.code} ${c.content}`.toLowerCase().includes(q))
  const groups = [...new Set(shown.map((c) => (c.common ? c.group || "Khác" : `Tiêu chí riêng – ${depts.find((d) => d.id === c.dept_id)?.name ?? ""}`)))]
  const groupOf = (c: Criterion) => (c.common ? c.group || "Khác" : `Tiêu chí riêng – ${depts.find((d) => d.id === c.dept_id)?.name ?? ""}`)

  const close = () => set({ tru: undefined })
  const save = async () => {
    setTried(true)
    if (customErr || bbErr) return
    setBusy(true); setErr(undefined)
    try {
      const r = await api.deduct({
        criterion_id: crit!.id, date, note, confirm_duplicate: confirmDup, photo,
        ...(unitOnly ? { dept_id: deptId } : { employee_id: empId }),
        lead: crit!.ld_mode === "OPTIONAL" && lead, collective: crit!.ld_mode === "OPTIONAL" && col,
        ...(isCustom ? { custom_points: n, bb_no: bbNo, bb_text: bbText } : {}),
        ...(isCut ? { cut_months: months } : {}),
      })
      toast.success(`Đã trừ ${r.employee_name}: ATĐ ${fmt(r.atd)}, HTNV ${fmt(r.htnv)}`)
      r.warnings.forEach((w) => toast.warning(w))
      close(); refresh()
    } catch (x) {
      if (x instanceof ApiError && x.status === 409) setDup(true)
      else setErr((x as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Trừ điểm</DialogTitle>
          <DialogDescription>Một lỗi trừ cả điểm ATĐ và điểm HTNV theo tiêu chí, tính ngay vào tháng của ngày vi phạm.</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel>Phòng ban</FieldLabel>
              <DeptSelect depts={depts} value={deptId ?? "all"} onChange={(v) => { setDeptId(v as number); setEmpId(undefined); setPickedId(undefined); resetCrit() }} />
            </Field>
            {!unitOnly && <Field>
              <FieldLabel>Nhân viên</FieldLabel>
              <NativeSelect value={empId ?? ""} onChange={(e) => { setEmpId(Number(e.target.value) || undefined); setDup(false); setKept(false) }}>
                <NativeSelectOption value="">Chọn nhân viên</NativeSelectOption>
                {deptEmps.map((e) => <NativeSelectOption key={e.id} value={e.id}>{e.code} – {e.name}</NativeSelectOption>)}
              </NativeSelect>
              <FieldDescription>Người đã nghỉ việc không có trong danh sách.</FieldDescription>
            </Field>}
          </div>
          <Field>
            <FieldLabel>Tiêu chí vi phạm</FieldLabel>
            <div className="relative"><Search className="text-muted-foreground absolute top-2.5 left-2 size-4" />
              <Input className="pl-8" placeholder="Gõ mã hoặc chữ trong hành vi để lọc, ví dụ A.II.03" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            <NativeSelect value={pickedId ?? ""} onChange={(e) => { setPickedId(Number(e.target.value) || undefined); resetCrit() }}>
              <NativeSelectOption value="">{!crits.length ? "Chưa có tiêu chí nào (nhập bộ tiêu chí chung ở Danh mục)" : shown.length ? `Chọn tiêu chí (${shown.length})` : "Không có tiêu chí khớp"}</NativeSelectOption>
              {groups.map((g) => (
                <NativeSelectOptGroup key={g} label={g}>
                  {shown.filter((c) => groupOf(c) === g).map((c) => (
                    <NativeSelectOption key={c.id} value={c.id}>{c.code} · {c.content.length > 90 ? c.content.slice(0, 90) + "…" : c.content}</NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ))}
            </NativeSelect>
          </Field>
          {auto && picked && (
            <Alert className="border-amber-300">
              <Info />
              <AlertDescription className="flex flex-wrap items-center gap-2">
                {pv!.progressive!.message}
                <Button size="xs" variant="outline" onClick={() => setKept(true)}>Vẫn tính theo {picked.code}</Button>
              </AlertDescription>
            </Alert>
          )}
          {crit && (
            <div className="grid gap-2 rounded-md border p-3 text-sm">
              <div><b>{crit.code}</b> · {crit.content}</div>
              <div className="flex flex-wrap gap-1.5">
                {crit.scopes.map((x) => <Badge key={x} variant="outline">{SCOPE_LABEL[x]}</Badge>)}
                {crit.ld_mode !== "NONE" && <Badge variant="outline">Liên đới: {LD_LABEL[crit.ld_mode]}</Badge>}
                {crit.rule !== "STANDARD" && <Badge className="bg-amber-100 text-amber-900">{RULE_LABEL[crit.rule]}</Badge>}
              </div>
              {crit.tech_note && <div className="text-muted-foreground text-xs">{crit.tech_note}</div>}
            </div>
          )}
          {isCustom && (
            <div className="grid gap-3 rounded-md border p-3">
              <Field data-invalid={(tried && !!customErr) || undefined}>
                <FieldLabel>Điểm trừ (10–100, áp cho cả ATĐ và HTNV)</FieldLabel>
                <Input className="w-32" inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)} />
                {tried && customErr && <FieldError>{customErr}</FieldError>}
              </Field>
              <Field data-invalid={(tried && !bbNo.trim()) || undefined}>
                <FieldLabel>Số biên bản của Hội đồng</FieldLabel>
                <Input value={bbNo} onChange={(e) => setBbNo(e.target.value)} placeholder="Ví dụ: BB-01/2026" />
              </Field>
              <Field data-invalid={(tried && !bbText.trim()) || undefined}>
                <FieldLabel>Nội dung biên bản</FieldLabel>
                <Textarea rows={2} value={bbText} onChange={(e) => setBbText(e.target.value)} />
                {tried && bbErr && <FieldError>{bbErr}</FieldError>}
              </Field>
            </div>
          )}
          {isCut && (
            <Field>
              <FieldLabel>Cắt điểm HTNV trong</FieldLabel>
              <NativeSelect value={months} onChange={(e) => setMonths(Number(e.target.value))}>
                {[3, 4, 5, 6].map((k) => <NativeSelectOption key={k} value={k}>{k} tháng tiếp theo</NativeSelectOption>)}
              </NativeSelect>
              <FieldDescription>Tháng này trừ {fmt(crit!.htnv)} điểm HTNV; {months} tháng sau điểm HTNV ghi 0 với nhãn "Đang cắt HTNV".</FieldDescription>
            </Field>
          )}
          {unitOnly && pv && (head
            ? <p className="text-sm">Tiêu chí áp dụng cho Đơn vị: trừ trực tiếp Trưởng đơn vị <b>{head.name} ({head.code})</b> của {pv.dept_name}.</p>
            : <Alert variant="destructive"><AlertTriangle /><AlertDescription>{pv.dept_name} chưa có Trưởng đơn vị, chưa trừ được. Chọn Trưởng đơn vị ở Danh mục → Phòng ban.</AlertDescription></Alert>)}
          {crit && (unitOnly ? head : emp) && (
            <Table>
              <TableHeader><TableRow><TableHead>Bị trừ</TableHead><TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead></TableRow></TableHeader>
              <TableBody>
                <TableRow><TableCell>{unitOnly ? `${head!.name} (Trưởng đơn vị)` : `${emp!.name} (cá nhân)`}</TableCell><TableCell className="text-right tabular-nums">{neg(atd)}</TableCell>
                  <TableCell className="text-right tabular-nums">{neg(htnv)}{isCut && ` + cắt ${months} tháng`}</TableCell></TableRow>
                {useLead && <TableRow><TableCell>{head!.name} (liên đới Trưởng đơn vị {fmt(rate * 100)}%)</TableCell><TableCell className="text-right tabular-nums">{neg(part(atd))}</TableCell><TableCell className="text-right tabular-nums">{neg(part(htnv))}</TableCell></TableRow>}
                {useCol && <TableRow><TableCell>Tập thể {pv?.dept_name} (liên đới {fmt(rate * 100)}%)</TableCell><TableCell className="text-right tabular-nums">{neg(part(atd))}</TableCell><TableCell className="text-right tabular-nums">{neg(part(htnv))}</TableCell></TableRow>}
              </TableBody>
            </Table>
          )}
          {crit && !unitOnly && crit.ld_mode === "OPTIONAL" && (
            <div className="grid gap-2 rounded-md border p-3 text-sm">
              <div className="font-medium">Liên đới gợi ý: {crit.ld_desc}</div>
              {crit.lead_allowed && head && !headIsMe && <label className="flex items-center gap-2"><Checkbox checked={lead} onCheckedChange={(v) => setLead(v === true)} /> Trừ Trưởng đơn vị {head.name} {fmt(rate * 100)}%</label>}
              <label className="flex items-center gap-2"><Checkbox checked={col} onCheckedChange={(v) => setCol(v === true)} /> Trừ Tập thể {pv?.dept_name} {fmt(rate * 100)}%</label>
            </div>
          )}
          {crit && !unitOnly && crit.ld_mode === "MANDATORY" && <p className="text-muted-foreground text-xs">Liên đới bắt buộc: {crit.ld_desc}. Ứng dụng tự trừ, không bỏ được.</p>}
          {crit && !unitOnly && crit.ld_mode !== "NONE" && pv?.warnings.map((w) => <Alert key={w} className="border-amber-300"><AlertTriangle /><AlertDescription>{w}</AlertDescription></Alert>)}
          {crit?.kpi && <Alert className="border-red-300"><AlertTriangle /><AlertDescription>Lỗi có phạm vi Công ty: được ghi nhận vào KPI Công ty.</AlertDescription></Alert>}
          <div className="grid grid-cols-2 gap-3">
            <Field data-invalid={future || undefined}>
              <FieldLabel>Ngày vi phạm</FieldLabel>
              <Input type="date" value={date} max={meta?.today} onChange={(e) => { setDate(e.target.value); setDup(false); setKept(false) }} />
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
      toast.success(`Đã hủy, ${d.employee_name} được cộng lại ${pts(d)}${d.kind === "personal" && d.parent_id === null ? " (kèm các lượt liên đới)" : ""}`)
      close(); refresh()
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hủy lượt trừ</DialogTitle>
          <DialogDescription>{d.employee_name} · {d.code} · {pts(d)} · ngày {dmy(d.date)}</DialogDescription>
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
export function ImportDialog({ open, onClose, title, cols, template, upload, extra, accept = ".xlsx", desc }: {
  open: boolean; onClose: () => void; title: string; cols?: string; template: string
  upload: (f: File) => Promise<ImportResult>; extra?: ReactNode; accept?: string; desc?: string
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
          <DialogDescription>{desc ?? `File Excel (.xlsx), dòng đầu là tiêu đề, gồm các cột: ${cols}. Dòng trùng mã sẽ được ghi đè bằng nội dung mới; dòng lỗi được bỏ qua.`}</DialogDescription>
        </DialogHeader>
        {extra}
        <input ref={ref} type="file" accept={accept} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        <button type="button" disabled={busy} onClick={() => ref.current?.click()}
          className="hover:bg-muted flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-sm disabled:opacity-60">
          {busy ? <Spinner className="size-6" /> : <Upload className="text-muted-foreground size-6" />}
          {busy ? "Đang đọc file..." : res ? "Chọn file khác" : accept.includes("json") ? "Bấm để chọn file JSON hoặc Excel" : "Bấm để chọn file Excel"}
        </button>
        {res && (
          <Alert>
            <FileSpreadsheet />
            <AlertTitle>Đã nhận {res.added + res.updated} dòng: thêm mới {res.added}, ghi đè {res.updated}{res.total !== undefined && ` · bộ hiện có ${res.total} tiêu chí`}</AlertTitle>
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
          <DialogDescription>{d.code} · {d.content} · {pts(d)} · ngày {dmy(d.date)}</DialogDescription>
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
      toast.success(choice === "cancel" ? `Đã hủy lượt trừ, ${d.employee_name} được cộng lại ${pts(d)}` : "Đã trả lời: giữ nguyên lượt trừ")
      close(); refresh()
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Trả lời phản hồi</DialogTitle>
          <DialogDescription>{d.employee_name} · {d.code} · {pts(d)} · ngày {dmy(d.date)}</DialogDescription>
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
          <FieldDescription>Nhân viên sẽ thấy lý do này.{choice === "cancel" && ` Điểm được cộng lại: ${pts(d)}.`}</FieldDescription>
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
