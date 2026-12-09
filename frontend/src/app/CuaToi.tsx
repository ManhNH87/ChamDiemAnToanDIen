import { useState } from "react"
import { KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { ScreenProps } from "@/shell/types"
import { api, type Deduction } from "./api"
import { FeedbackDialog, PasswordDialog } from "./dialogs"
import { FeedbackNote } from "./NhanVien"
import { dmy, fmt, GradeBadge, Loadable, set, StateBadge, useApi, useMeta } from "./store"

/** Màn hình của nhân viên: chỉ thấy điểm của chính mình, gửi phản hồi lượt bị trừ */
export function CuaToi(_: ScreenProps) {
  const { meta, month } = useMeta()
  const [fb, setFb] = useState<Deduction>()
  const [pw, setPw] = useState(false)
  const q = useApi(() => (month ? api.mySummary(month) : new Promise<never>(() => {})), [month])
  return (
    <Loadable q={q} rows={4}>
      {(s) => (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Điểm của tôi</CardTitle>
              <CardDescription>{s.employee.name} · {s.employee.code} · {s.employee.dept_name}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="text-muted-foreground text-xs">Tháng {s.month}{s.locked && " · đã khóa"}</div>
              <div className="flex items-center gap-3"><span className="text-primary text-5xl font-bold tabular-nums">{fmt(s.score)}</span><GradeBadge grade={s.grade} /></div>
              <Progress value={Math.max(0, Math.min(100, s.score))} />
              <div className="text-muted-foreground text-sm">{s.count ? `${s.count} lần bị trừ, tổng −${fmt(s.lost)} điểm` : "Không bị trừ điểm"}</div>
              <div className="grid grid-cols-3 gap-2">
                {s.history.slice(0, 6).map((h) => (
                  <button key={h.month} type="button" onClick={() => set({ month: h.month })}
                    className={`rounded-lg border p-2 text-left text-xs ${h.month === s.month ? "border-primary ring-primary/30 ring-2" : "hover:bg-muted"}`}>
                    <div className="text-muted-foreground">{h.month}</div>
                    <div className="text-base font-semibold tabular-nums">{fmt(h.score)}</div>
                  </button>
                ))}
              </div>
              <Button variant="outline" onClick={() => setPw(true)}><KeyRound /> Đổi mật khẩu</Button>
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Các lượt bị trừ tháng {s.month}</CardTitle>
              <CardDescription>Thấy chưa đúng thì bấm Phản hồi. Mỗi lượt gửi được một lần, trong tháng của lượt trừ.</CardDescription>
              <CardAction className="flex gap-1">
                {(meta?.months ?? []).slice(0, 3).map((m) => <Button key={m} size="sm" variant={m === month ? "default" : "outline"} onClick={() => set({ month: m })}>{m}</Button>)}
              </CardAction>
            </CardHeader>
            <CardContent>
              {!s.deductions.length ? (
                <Empty className="border py-8"><EmptyHeader><EmptyTitle>Tháng này bạn không bị trừ điểm</EmptyTitle><EmptyDescription>Giữ vững nhé!</EmptyDescription></EmptyHeader></Empty>
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead className="w-24">Ngày</TableHead><TableHead>Lỗi vi phạm</TableHead><TableHead className="text-right">Điểm</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-28" /></TableRow></TableHeader>
                  <TableBody>
                    {s.deductions.map((d) => (
                      <TableRow key={d.id} className={d.status === "cancelled" ? "text-muted-foreground" : ""}>
                        <TableCell>{dmy(d.date)}</TableCell>
                        <TableCell className="whitespace-normal">
                          <div>{d.content}</div>
                          <div className="text-muted-foreground text-xs">Người trừ: {d.by}{d.note && ` · ${d.note}`}</div>
                          {d.status === "cancelled" && !d.feedback && <div className="text-muted-foreground text-xs">Đã hủy: {d.cancel_reason}</div>}
                          {d.feedback && <FeedbackNote d={d} mine />}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">−{fmt(d.points)}</TableCell>
                        <TableCell><StateBadge d={d} /></TableCell>
                        <TableCell className="text-right">{d.can_feedback && <Button size="sm" variant="outline" onClick={() => setFb(d)}>Phản hồi</Button>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          <FeedbackDialog d={fb} onClose={() => setFb(undefined)} />
          <PasswordDialog open={pw} onClose={() => setPw(false)} />
        </div>
      )}
    </Loadable>
  )
}
