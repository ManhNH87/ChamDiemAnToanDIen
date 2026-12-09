import { useState } from "react"
import { ArrowLeft, Camera, MessageSquare, MoreHorizontal, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { go, type ScreenProps } from "@/shell/types"
import { MONTHS, type Deduction } from "./mock"
import { CancelDialog, ReplyDialog } from "./dialogs"
import { deptName, empOf, fmt, GradeBadge, isLocked, monthOf, scoreRow, set, StateBadge, useStore } from "./store"

/** Lượt trừ của một người trong một tháng, kèm phản hồi */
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
          {!compact && <TableHead>Người trừ</TableHead>}<TableHead>Tình trạng</TableHead><TableHead className="w-24" />
        </TableRow></TableHeader>
        <TableBody>
          {list.map((d) => (
            <TableRow key={d.id} className={d.status === "cancelled" ? "text-muted-foreground" : ""}>
              <TableCell>{d.date}</TableCell>
              <TableCell className="whitespace-normal">
                <div><span className="font-medium">{d.code}</span> · {d.content}</div>
                {(d.note || d.photo) && <div className="text-muted-foreground flex items-center gap-1 text-xs">{d.photo && <Camera className="size-3" />}{d.note}</div>}
                {d.feedback && (
                  <div className="text-muted-foreground mt-1 flex gap-1 text-xs"><MessageSquare className="mt-0.5 size-3 shrink-0" />
                    <span>“{d.feedback.text}”{d.feedback.reply && <> → {d.feedback.repliedBy}: {d.feedback.replyReason}</>}</span></div>
                )}
                {d.status === "cancelled" && <div className="text-xs">Hủy bởi {d.cancelledBy}: {d.cancelReason}</div>}
              </TableCell>
              <TableCell className="text-right tabular-nums">−{fmt(d.points)}</TableCell>
              {!compact && <TableCell>{d.by}</TableCell>}
              <TableCell><StateBadge d={d} /></TableCell>
              <TableCell className="text-right">
                {d.feedback && !d.feedback.reply && d.status === "active"
                  ? <Button size="sm" variant="outline" onClick={() => setReply(d)}>Trả lời</Button>
                  : d.status === "active" && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {d.photo && <DropdownMenuItem>Xem ảnh bằng chứng</DropdownMenuItem>}
                        <DropdownMenuItem variant="destructive" onSelect={() => setCancel(d)}>
                          Hủy lượt trừ{isLocked(monthOf(d.date)) && " (quản trị viên)"}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CancelDialog d={cancel} onClose={() => setCancel(undefined)} />
      <ReplyDialog d={reply} onClose={() => setReply(undefined)} />
    </>
  )
}

/** Nội dung chi tiết nhân viên: dùng ở màn hình chi tiết và khung bên phải của phương án B */
export function EmployeeDetail({ empId, compact }: { empId: string; compact?: boolean }) {
  const s = useStore()
  const e = empOf(empId)
  if (!e) return null
  const cur = scoreRow(s, e, s.month)
  const list = s.deductions.filter((d) => d.empId === e.id && monthOf(d.date) === s.month)
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{e.name} {!e.active && <Badge variant="outline">Đã nghỉ việc</Badge>}</CardTitle>
          <CardDescription>{e.id} · {e.title} · {deptName(e.deptId)} · vào làm {e.joined}</CardDescription>
          <CardAction>{e.active && <Button onClick={() => set({ tru: { empId: e.id } })}><Plus /> Trừ điểm</Button>}</CardAction>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-6">
          <div>
            <div className="text-muted-foreground text-xs">Điểm tháng {s.month}</div>
            <div className="flex items-center gap-2"><span className="text-4xl font-semibold tabular-nums">{fmt(cur.score)}</span><GradeBadge grade={cur.grade} /></div>
            <div className="text-muted-foreground text-xs">{cur.count} lần bị trừ, tổng −{fmt(cur.lost)} điểm{isLocked(s.month) && " · tháng đã khóa"}</div>
          </div>
          <div className={`grid flex-1 gap-2 ${compact ? "grid-cols-3" : "grid-cols-6"}`}>
            {MONTHS.slice(0, compact ? 3 : 6).map((mo) => {
              const r = scoreRow(s, e, mo)
              return (
                <button key={mo} type="button" onClick={() => set({ month: mo })}
                  className={`rounded-lg border p-2 text-left text-xs ${mo === s.month ? "border-primary ring-primary/30 ring-2" : "hover:bg-muted"}`}>
                  <div className="text-muted-foreground">{mo}</div>
                  <div className="text-base font-semibold tabular-nums">{fmt(r.score)}</div>
                  <GradeBadge grade={r.grade} />
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Lượt trừ tháng {s.month}</CardTitle></CardHeader>
        <CardContent><DeductionList list={list} compact={compact} /></CardContent>
      </Card>
    </div>
  )
}

export function ChiTiet(_: ScreenProps) {
  const s = useStore()
  return (
    <>
      <div><Button variant="ghost" onClick={() => go("bang-diem")}><ArrowLeft /> Bảng điểm</Button></div>
      {s.empId ? <EmployeeDetail empId={s.empId} /> : <Empty><EmptyHeader><EmptyTitle>Chưa chọn nhân viên</EmptyTitle></EmptyHeader></Empty>}
    </>
  )
}
