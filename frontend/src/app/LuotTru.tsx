import { useState } from "react"
import { Camera, MessageSquare, MoreHorizontal, Plus, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { go, type ScreenProps } from "@/shell/types"
import { MONTHS, type Deduction } from "./mock"
import { CancelDialog, DeptSelect, ReplyDialog } from "./dialogs"
import { deptName, empOf, fmt, isLocked, monthOf, set, StateBadge, useStore } from "./store"

type Tab = "all" | "pending" | "cancelled"

export function LuotTru({ variant }: ScreenProps) {
  const s = useStore()
  const [tab, setTab] = useState<Tab>("all")
  const [q, setQ] = useState("")
  const [cancel, setCancel] = useState<Deduction>()
  const [reply, setReply] = useState<Deduction>()

  const base = s.deductions
    .filter((d) => monthOf(d.date) === s.month && (s.deptId === "all" || d.deptId === s.deptId))
    .filter((d) => { const e = empOf(d.empId)!; const k = q.toLowerCase(); return !k || e.name.toLowerCase().includes(k) || e.id.toLowerCase().includes(k) || d.code.toLowerCase().includes(k) })
  const pending = base.filter((d) => d.status === "active" && d.feedback && !d.feedback.reply)
  const cancelled = base.filter((d) => d.status === "cancelled")
  const list = (tab === "pending" ? pending : tab === "cancelled" ? cancelled : base)
    .slice().sort((a, b) => b.date.split("/").reverse().join("").localeCompare(a.date.split("/").reverse().join("")))

  const actions = (d: Deduction) =>
    d.status === "active" && d.feedback && !d.feedback.reply
      ? <Button size="sm" variant="outline" onClick={() => setReply(d)}>Trả lời</Button>
      : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => { set({ empId: d.empId }); go("chi-tiet") }}>Xem nhân viên</DropdownMenuItem>
            {d.photo && <DropdownMenuItem>Xem ảnh bằng chứng</DropdownMenuItem>}
            {d.status === "active" && <DropdownMenuItem variant="destructive" onSelect={() => setCancel(d)}>Hủy lượt trừ{isLocked(monthOf(d.date)) && " (quản trị viên)"}</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      )

  const empCell = (d: Deduction) => { const e = empOf(d.empId)!; return <><div className="font-medium">{e.name}</div><div className="text-muted-foreground text-xs">{e.id} · {deptName(d.deptId)}</div></> }
  const critCell = (d: Deduction) => (
    <>
      <div><span className="font-medium">{d.code}</span> · {d.content}</div>
      {(d.note || d.photo) && <div className="text-muted-foreground flex items-center gap-1 text-xs">{d.photo && <Camera className="size-3" />}{d.note}</div>}
      {d.feedback && <div className="text-muted-foreground mt-0.5 flex gap-1 text-xs"><MessageSquare className="mt-0.5 size-3 shrink-0" /><span>“{d.feedback.text}”{d.feedback.reply && <> → {d.feedback.replyReason}</>}</span></div>}
      {d.status === "cancelled" && <div className="text-muted-foreground text-xs">Hủy bởi {d.cancelledBy}: {d.cancelReason}</div>}
    </>
  )

  // C: nhóm theo ngày, dạng thẻ
  const byDate = [...new Set(list.map((d) => d.date))]

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <h2 className="font-heading text-primary text-xl font-bold">Lượt trừ điểm tháng {s.month}</h2>
          <p className="text-muted-foreground text-sm">{isLocked(s.month) ? "Tháng đã khóa: chỉ quản trị viên hủy được." : "Người trừ tự hủy được trong tháng này."}</p>
        </div>
        <Button onClick={() => set({ tru: {} })}><Plus /> Trừ điểm</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="w-64"><InputGroupAddon><Search /></InputGroupAddon><InputGroupInput placeholder="Tìm tên, mã NV, mã tiêu chí" value={q} onChange={(e) => setQ(e.target.value)} /></InputGroup>
        <NativeSelect value={s.month} onChange={(e) => set({ month: e.target.value })}>{MONTHS.map((m) => <NativeSelectOption key={m} value={m}>Tháng {m}</NativeSelectOption>)}</NativeSelect>
        <DeptSelect all value={s.deptId} onChange={(v) => set({ deptId: v })} />
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="ml-auto">
          <TabsList>
            <TabsTrigger value="all">Tất cả <Badge variant="secondary">{base.length}</Badge></TabsTrigger>
            <TabsTrigger value="pending">Chờ trả lời <Badge className="bg-amber-100 text-amber-900">{pending.length}</Badge></TabsTrigger>
            <TabsTrigger value="cancelled">Đã hủy <Badge variant="secondary">{cancelled.length}</Badge></TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {!list.length ? <Empty className="border"><EmptyHeader><EmptyTitle>Không có lượt trừ</EmptyTitle></EmptyHeader></Empty>
        : variant.id === "c" ? (
          <div className="flex flex-col gap-4">
            {byDate.map((date) => (
              <div key={date}>
                <div className="text-primary mb-2 text-sm font-semibold">Ngày {date}</div>
                <div className="bg-card divide-y rounded-md border">
                  {list.filter((d) => d.date === date).map((d) => (
                    <div key={d.id} className={`flex items-start gap-4 p-3 ${d.status === "cancelled" ? "text-muted-foreground" : ""}`}>
                      <div className="w-48 shrink-0">{empCell(d)}</div>
                      <div className="min-w-0 flex-1 text-sm">{critCell(d)}<div className="text-muted-foreground text-xs">Người trừ: {d.by}</div></div>
                      <div className="w-14 text-right font-semibold tabular-nums">−{fmt(d.points)}</div>
                      <div className="w-40"><StateBadge d={d} /></div>
                      <div className="w-20 text-right">{actions(d)}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-card rounded-md border">
            <Table>
              <TableHeader className="bg-secondary"><TableRow>
                <TableHead className="w-24">Ngày</TableHead><TableHead>Nhân viên</TableHead><TableHead>Tiêu chí</TableHead>
                <TableHead className="text-right">Điểm</TableHead><TableHead>Người trừ</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-20" />
              </TableRow></TableHeader>
              <TableBody>
                {list.map((d) => (
                  <TableRow key={d.id} className={d.status === "cancelled" ? "text-muted-foreground" : ""}>
                    <TableCell>{d.date}</TableCell>
                    <TableCell>{empCell(d)}</TableCell>
                    <TableCell className="max-w-md whitespace-normal">{critCell(d)}</TableCell>
                    <TableCell className="text-right tabular-nums">−{fmt(d.points)}</TableCell>
                    <TableCell className="text-sm">{d.by}</TableCell>
                    <TableCell><StateBadge d={d} /></TableCell>
                    <TableCell className="text-right">{actions(d)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      <CancelDialog d={cancel} onClose={() => setCancel(undefined)} />
      <ReplyDialog d={reply} onClose={() => setReply(undefined)} />
    </>
  )
}
