import { useState } from "react"
import { toast } from "sonner"
import { AlertTriangle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import type { ScreenProps } from "@/shell/types"
import { api, type Settings } from "./api"
import { fmt, Loadable, refresh, useApi } from "./store"

function Form({ initial }: { initial: Settings }) {
  const [f, setF] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const num = (k: keyof Settings, label: string, hint?: string) => (
    <Field><FieldLabel>{label}</FieldLabel>
      <Input type="number" step="0.5" value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} />
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  )
  const save = async () => {
    setBusy(true); setErr(undefined)
    try { setF(await api.saveSettings(f)); toast.success("Đã lưu cài đặt"); refresh() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <Card className="max-w-2xl">
      <CardHeader><CardTitle>Điểm và xếp loại</CardTitle><CardDescription>Áp dụng khi tính bảng điểm mọi tháng.</CardDescription></CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-3">
          {num("start", "Điểm đầu tháng")}
          {num("good", "Tốt: từ", "điểm trở lên")}
          {num("fair", "Khá: từ", "đến dưới mức Tốt")}
        </div>
        {err && <Alert variant="destructive"><AlertTriangle /><AlertDescription>{err}</AlertDescription></Alert>}
      </CardContent>
      <CardFooter className="flex justify-between gap-3">
        <span className="text-muted-foreground text-xs">Dưới {fmt(f.fair)} điểm: Cần nhắc nhở.</span>
        <Button disabled={busy} onClick={save}>{busy && <Spinner />} Lưu cài đặt</Button>
      </CardFooter>
    </Card>
  )
}

export function CaiDat(_: ScreenProps) {
  const q = useApi(() => api.settings(), [])
  return (
    <>
      <h2 className="font-heading text-primary text-xl font-bold">Cài đặt</h2>
      <Loadable q={q} rows={3}>{(s) => <Form initial={s} />}</Loadable>
    </>
  )
}
