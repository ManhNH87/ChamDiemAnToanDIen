import { useState } from "react"
import { ArrowLeft, Camera, MessageSquare, MoreHorizontal, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { go, type ScreenProps } from "@/shell/types"
import { api, type Deduction } from "./api"
import { CancelDialog, ReplyDialog } from "./dialogs"
import { useCan } from "./session"
import { dmy, fmt, GradeBadge, Loadable, set, StateBadge, useApi, useMeta, useStore } from "./store"

export function DeductionActions({ d, onCancel, onReply, showEmployee }: { d: Deduction; onCancel: (d: Deduction) => void; onReply?: (d: Deduction) => void; showEmployee?: boolean }) {
  const reply = d.can_reply && onReply
  if (!d.can_cancel && !d.photo && !showEmployee && !reply) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {reply && <DropdownMenuItem onSelect={() => onReply(d)}><MessageSquare /> Trả lời phản hồi</DropdownMenuItem>}
        {showEmployee && <DropdownMenuItem onSelect={() => { set({ empId: d.employee_id }); go("chi-tiet") }}>Xem nhân viên</DropdownMenuItem>}
        {d.photo && <DropdownMenuItem onSelect={() => window.open(api.photoUrl(d.id), "_blank")}>Xem ảnh bằng chứng</DropdownMenuItem>}
        {d.can_cancel && <DropdownMenuItem variant="destructive" onSelect={() => onCancel(d)}>Hủy lượt trừ{d.locked && " (tháng đã khóa)"}</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function CritCell({ d }: { d: Deduction }) {
  return (
    <>
      <div><span className="font-medium">{d.code}</span> · {d.content}</div>
      {(d.note || d.photo) && <div className="text-muted-foreground flex items-center gap-1 text-xs">{d.photo && <Camera className="size-3" />}{d.note}</div>}
      {d.status === "cancelled" && !(d.feedback?.reply === "cancel") && <div className="text-muted-foreground text-xs">Hủy bởi {d.cancelled_by}: {d.cancel_reason}</div>}
      {d.feedback && <FeedbackNote d={d} />}
    </>
  )
}

/** Phản hồi của nhân viên và câu trả lời của quản lý */
export function FeedbackNote({ d, mine }: { d: Deduction; mine?: boolean }) {
  const f = d.feedback!
  return (
    <div className="mt-1 flex flex-col gap-0.5 text-xs">
      <div className="text-muted-foreground flex gap-1"><MessageSquare className="mt-0.5 size-3 shrink-0" />{mine ? "Bạn" : "Phản hồi"}: “{f.text}”</div>
      {f.reply
        ? <div className={f.reply === "cancel" ? "text-green-700" : "text-muted-foreground"}>↳ {f.replied_by}: {f.reply === "cancel" ? "Hủy lượt trừ" : "Giữ nguyên"} – {f.reply_reason}</div>
        : <div className="text-amber-700">↳ Chờ quản lý trả lời</div>}
    </div>
  )
}

/** Lượt trừ của một người trong một tháng */
export function DeductionList({ list, compact }: { list: Deduction[]; compact?: boolean }) {
  const [cancel, setCancel] = useState<Deduction>()
  const [reply, setReply] = useState<Deduction>()
  if (!list.length) return (
    <Empty className="border py-8"><EmptyHeader><EmptyTitle>Không bị trừ điểm</EmptyTitle><EmptyDescription>Tháng này chưa có lượt trừ nào.</EmptyDescription></EmptyHeader></Empty>
  )
  return (
    <>
      <Table>
        <TableHeader><TableRow>
          <TableHead className="w-24">Ngày</TableHead><TableHead>Tiêu chí</TableHead><TableHead className="text-right">Điểm</TableHead>
          {!compact && <TableHead>Người trừ</TableHead>}<TableHead>Tình trạng</TableHead><TableHead className="w-12" />
        </TableRow></TableHeader>
        <TableBody>
          {list.map((d) => (
            <TableRow key={d.id} className={d.status === "cancelled" ? "text-muted-foreground" : ""}>
              <TableCell>{dmy(d.date)}</TableCell>
              <TableCell className="whitespace-normal"><CritCell d={d} /></TableCell>
              <TableCell className="text-right tabular-nums">−{fmt(d.points)}</TableCell>
              {!compact && <TableCell>{d.by}</TableCell>}
              <TableCell><StateBadge d={d} /></TableCell>
              <TableCell className="text-right"><DeductionActions d={d} onCancel={setCancel} onReply={setReply} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CancelDialog d={cancel} onClose={() => setCancel(undefined)} />
      <ReplyDialog d={reply} onClose={() => setReply(undefined)} />
    </>
  )
}

/** Chi tiết nhân viên: dùng ở màn hình chi tiết và khung bên phải của bố cục B */
export function EmployeeDetail({ empId, compact }: { empId: number; compact?: boolean }) {
  const { month } = useMeta()
  const q = useApi(() => (month ? api.summary(empId, month) : new Promise<never>(() => {})), [empId, month])
  const canDeduct = useCan("deduct")
  return (
    <Loadable q={q} rows={4}>
      {(s) => (
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{s.employee.name} {!s.employee.active && <Badge variant="outline">Đã nghỉ việc</Badge>}</CardTitle>
              <CardDescription>{[s.employee.code, s.employee.title, s.employee.dept_name, s.employee.joined && `vào làm ${dmy(s.employee.joined)}`].filter(Boolean).join(" · ")}</CardDescription>
              <CardAction>{canDeduct && s.employee.active && <Button onClick={() => set({ tru: { empId: s.employee.id } })}><Plus /> Trừ điểm</Button>}</CardAction>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end gap-6">
              <div>
                <div className="text-muted-foreground text-xs">Điểm tháng {s.month}</div>
                <div className="flex items-center gap-2"><span className="text-4xl font-semibold tabular-nums">{fmt(s.score)}</span><GradeBadge grade={s.grade} /></div>
                <div className="text-muted-foreground text-xs">{s.count} lần bị trừ{s.count > 0 && `, tổng −${fmt(s.lost)} điểm`}{s.locked && " · tháng đã khóa"}</div>
              </div>
              <div className={`grid flex-1 gap-2 ${compact ? "grid-cols-3" : "grid-cols-6"}`}>
                {s.history.slice(0, compact ? 3 : 6).map((h) => (
                  <button key={h.month} type="button" onClick={() => set({ month: h.month })}
                    className={`rounded-lg border p-2 text-left text-xs ${h.month === s.month ? "border-primary ring-primary/30 ring-2" : "hover:bg-muted"}`}>
                    <div className="text-muted-foreground">{h.month}</div>
                    <div className="text-base font-semibold tabular-nums">{fmt(h.score)}</div>
                    <GradeBadge grade={h.grade} />
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Lượt trừ tháng {s.month}</CardTitle></CardHeader>
            <CardContent><DeductionList list={s.deductions} compact={compact} /></CardContent>
          </Card>
        </div>
      )}
    </Loadable>
  )
}

export function ChiTiet(_: ScreenProps) {
  const s = useStore()
  return (
    <>
      <div><Button variant="ghost" onClick={() => go("bang-diem")}><ArrowLeft /> Bảng điểm</Button></div>
      {s.empId ? <EmployeeDetail empId={s.empId} /> : <Empty><EmptyHeader><EmptyTitle>Chưa chọn nhân viên</EmptyTitle><EmptyDescription>Quay lại bảng điểm và bấm vào một người.</EmptyDescription></EmptyHeader></Empty>}
    </>
  )
}
