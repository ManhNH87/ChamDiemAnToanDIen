import { useState } from "react"
import { Plus, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ScreenProps } from "@/shell/types"
import { api, type Deduction, type Dept } from "./api"
import { CancelDialog, DeptSelect, ReplyDialog, useDepts } from "./dialogs"
import { can } from "./session"
import { CritCell, DeductionActions } from "./NhanVien"
import { dmy, Loadable, neg, set, StateBadge, useApi, useMeta, useStore } from "./store"

type Tab = "all" | "pending" | "active" | "cancelled"

export function LuotTru({ variant }: ScreenProps) {
  const s = useStore()
  const { meta, month } = useMeta()
  const depts = useDepts().data ?? []
  const [tab, setTab] = useState<Tab>("all")
  const [q, setQ] = useState("")
  const [cancel, setCancel] = useState<Deduction>()
  const [reply, setReply] = useState<Deduction>()
  const data = useApi(() => (month ? api.deductions(month, s.deptId === "all" ? undefined : s.deptId) : new Promise<never>(() => {})), [month, s.deptId])
  const locked = !!meta && month !== meta.current_month

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <h2 className="font-heading text-primary text-xl font-bold">Lượt trừ điểm tháng {month}</h2>
          <p className="text-muted-foreground text-sm">{locked ? "Tháng đã khóa: chỉ quản trị viên hủy được." : "Lượt trừ sai thì hủy và ghi lý do, điểm được cộng lại ngay. Phản hồi của nhân viên nằm ở thẻ Chờ trả lời."}</p>
        </div>
        {can("deduct") && <Button onClick={() => set({ tru: {} })}><Plus /> Trừ điểm</Button>}
      </div>
      <Loadable q={data}>
        {(all) => {
          const k = q.trim().toLowerCase()
          const base = all.filter((d) => !k || d.employee_name.toLowerCase().includes(k) || (d.employee_code ?? "").toLowerCase().includes(k) || d.code.toLowerCase().includes(k))
          const active = base.filter((d) => d.status === "active")
          const cancelled = base.filter((d) => d.status === "cancelled")
          const pending = active.filter((d) => d.feedback && !d.feedback.reply)
          const list = tab === "active" ? active : tab === "cancelled" ? cancelled : tab === "pending" ? pending : base
          return (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <InputGroup className="w-64"><InputGroupAddon><Search /></InputGroupAddon><InputGroupInput placeholder="Tìm tên, mã NV, mã tiêu chí" value={q} onChange={(e) => setQ(e.target.value)} /></InputGroup>
                <NativeSelect value={month} onChange={(e) => set({ month: e.target.value })}>{(meta?.months ?? [month]).map((m) => <NativeSelectOption key={m} value={m}>Tháng {m}</NativeSelectOption>)}</NativeSelect>
                <DeptSelect all value={s.deptId} onChange={(v) => set({ deptId: v })} />
                <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="ml-auto">
                  <TabsList>
                    <TabsTrigger value="all">Tất cả <Badge variant="secondary">{base.length}</Badge></TabsTrigger>
                    <TabsTrigger value="pending">Chờ trả lời <Badge className={pending.length ? "bg-amber-500 text-white" : ""} variant={pending.length ? "default" : "secondary"}>{pending.length}</Badge></TabsTrigger>
                    <TabsTrigger value="active">Hiệu lực <Badge variant="secondary">{active.length}</Badge></TabsTrigger>
                    <TabsTrigger value="cancelled">Đã hủy <Badge variant="secondary">{cancelled.length}</Badge></TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              {!list.length ? <Empty className="border"><EmptyHeader><EmptyTitle>Không có lượt trừ</EmptyTitle></EmptyHeader></Empty>
                : variant.id === "c" ? <ByDate list={list} depts={depts} onCancel={setCancel} onReply={setReply} /> : <DedTable list={list} depts={depts} onCancel={setCancel} onReply={setReply} />}
            </>
          )
        }}
      </Loadable>
      <CancelDialog d={cancel} onClose={() => setCancel(undefined)} />
      <ReplyDialog d={reply} onClose={() => setReply(undefined)} />
    </>
  )
}

const deptOf = (depts: Dept[], id: number) => depts.find((d) => d.id === id)?.name ?? ""
function EmpCell({ d, depts }: { d: Deduction; depts: Dept[] }) {
  return <><div className="font-medium">{d.employee_name}</div><div className="text-muted-foreground text-xs">{[d.employee_code, deptOf(depts, d.dept_id)].filter(Boolean).join(" · ")}</div></>
}

type ListProps = { list: Deduction[]; depts: Dept[]; onCancel: (d: Deduction) => void; onReply: (d: Deduction) => void }
function DedTable({ list, depts, onCancel, onReply }: ListProps) {
  return (
    <div className="bg-card rounded-md border">
      <Table>
        <TableHeader className="bg-secondary"><TableRow>
          <TableHead className="w-24">Ngày</TableHead><TableHead>Nhân viên</TableHead><TableHead>Tiêu chí</TableHead>
          <TableHead className="text-right">ATĐ</TableHead><TableHead className="text-right">HTNV</TableHead><TableHead>Người trừ</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-24" />
        </TableRow></TableHeader>
        <TableBody>
          {list.map((d) => (
            <TableRow key={d.id} className={d.status === "cancelled" ? "text-muted-foreground" : ""}>
              <TableCell>{dmy(d.date)}</TableCell>
              <TableCell><EmpCell d={d} depts={depts} /></TableCell>
              <TableCell className="max-w-md whitespace-normal"><CritCell d={d} /></TableCell>
              <TableCell className="text-right tabular-nums">{neg(d.atd)}</TableCell>
              <TableCell className="text-right tabular-nums">{neg(d.htnv)}</TableCell>
              <TableCell className="text-sm">{d.by}</TableCell>
              <TableCell><StateBadge d={d} /></TableCell>
              <TableCell className="text-right whitespace-nowrap">{d.can_reply && <Button size="sm" variant="outline" onClick={() => onReply(d)}>Trả lời</Button>}<DeductionActions d={d} onCancel={onCancel} onReply={onReply} showEmployee /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** Bố cục C: nhóm theo ngày */
function ByDate({ list, depts, onCancel, onReply }: ListProps) {
  const dates = [...new Set(list.map((d) => d.date))]
  return (
    <div className="flex flex-col gap-4">
      {dates.map((date) => (
        <div key={date}>
          <div className="text-primary mb-2 text-sm font-semibold">Ngày {dmy(date)}</div>
          <div className="bg-card divide-y rounded-md border">
            {list.filter((d) => d.date === date).map((d) => (
              <div key={d.id} className={`flex items-start gap-4 p-3 ${d.status === "cancelled" ? "text-muted-foreground" : ""}`}>
                <div className="w-48 shrink-0"><EmpCell d={d} depts={depts} /></div>
                <div className="min-w-0 flex-1 text-sm"><CritCell d={d} /><div className="text-muted-foreground text-xs">Người trừ: {d.by}</div></div>
                <div className="w-24 text-right text-xs tabular-nums"><div>ATĐ <b>{neg(d.atd)}</b></div><div>HTNV <b>{neg(d.htnv)}</b></div></div>
                <div className="w-24"><StateBadge d={d} /></div>
                <div className="flex min-w-10 justify-end">{d.can_reply && <Button size="sm" variant="outline" onClick={() => onReply(d)}>Trả lời</Button>}<DeductionActions d={d} onCancel={onCancel} onReply={onReply} showEmployee /></div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
