import { useState } from "react"
import { ArrowLeft, KeyRound, MessageSquare } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { go, type ScreenProps } from "@/shell/types"
import { CURRENT_MONTH, MONTHS, type Deduction } from "./mock"
import { FeedbackDialog, PasswordDialog } from "./dialogs"
import { deptName, empOf, fmt, GradeBadge, monthOf, scoreRow, StateBadge, useStore } from "./store"

const MY_ID = "NV002"

/** Màn hình của nhân viên: chỉ thấy điểm của chính mình */
export function CuaToi(_: ScreenProps) {
  const s = useStore()
  const e = empOf(MY_ID)!
  const [month, setMonth] = useState(CURRENT_MONTH)
  const [fb, setFb] = useState<Deduction>()
  const [pw, setPw] = useState(false)
  const r = scoreRow(s, e, month)
  const list = s.deductions.filter((d) => d.empId === e.id && monthOf(d.date) === month)
  return (
    <>
      <Alert><AlertDescription className="flex items-center gap-2">
        Đây là màn hình nhân viên thấy khi đăng nhập (minh họa với {e.name}). Nhân viên không thấy menu quản lý.
        <Button size="sm" variant="outline" className="ml-auto" onClick={() => go("bang-diem")}><ArrowLeft /> Về màn hình quản trị</Button>
      </AlertDescription></Alert>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Điểm của tôi</CardTitle><CardDescription>{e.name} · {e.id} · {deptName(e.deptId)}</CardDescription></CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="text-muted-foreground text-xs">Tháng {month}</div>
            <div className="flex items-center gap-3"><span className="text-primary text-5xl font-bold tabular-nums">{fmt(r.score)}</span><GradeBadge grade={r.grade} /></div>
            <Progress value={Math.max(0, r.score)} />
            <div className="text-muted-foreground text-sm">{r.count} lần bị trừ, tổng −{fmt(r.lost)} điểm</div>
            <Button variant="outline" onClick={() => setPw(true)}><KeyRound /> Đổi mật khẩu</Button>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Các lượt bị trừ</CardTitle>
            <CardDescription>Thấy chưa đúng thì bấm Phản hồi, trong tháng của lượt trừ.</CardDescription>
            <CardAction className="flex gap-1">
              {MONTHS.slice(0, 3).map((m) => <Button key={m} size="sm" variant={m === month ? "default" : "outline"} onClick={() => setMonth(m)}>{m}</Button>)}
            </CardAction>
          </CardHeader>
          <CardContent>
            {!list.length ? <p className="text-muted-foreground py-6 text-center text-sm">Tháng này bạn không bị trừ điểm.</p> : (
              <Table>
                <TableHeader><TableRow><TableHead>Ngày</TableHead><TableHead>Lỗi vi phạm</TableHead><TableHead className="text-right">Điểm</TableHead><TableHead>Tình trạng</TableHead><TableHead className="w-28" /></TableRow></TableHeader>
                <TableBody>
                  {list.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{d.date}</TableCell>
                      <TableCell className="whitespace-normal">
                        <div>{d.content}</div><div className="text-muted-foreground text-xs">Người trừ: {d.by}{d.note && ` · ${d.note}`}</div>
                        {d.feedback && <div className="text-muted-foreground mt-1 flex gap-1 text-xs"><MessageSquare className="mt-0.5 size-3 shrink-0" />Bạn: “{d.feedback.text}”{d.feedback.reply && ` → ${d.feedback.replyReason}`}</div>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">−{fmt(d.points)}</TableCell>
                      <TableCell><StateBadge d={d} /></TableCell>
                      <TableCell className="text-right">
                        {!d.feedback && d.status === "active" && month === CURRENT_MONTH && <Button size="sm" variant="outline" onClick={() => setFb(d)}>Phản hồi</Button>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
      <FeedbackDialog d={fb} onClose={() => setFb(undefined)} />
      <PasswordDialog open={pw} onClose={() => setPw(false)} />
    </>
  )
}
