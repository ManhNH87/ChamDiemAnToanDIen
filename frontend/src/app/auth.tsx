import { useEffect, useState, type ReactNode } from "react"
import { AlertTriangle, Info, LogIn, ShieldCheck } from "lucide-react"
import { Toaster } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { AppShell } from "@/shell/AppShell"
import logo from "@/assets/logo-full.png"
import { api, setUnauthorizedHandler, type Me } from "./api"
import { makeConfig } from "./config"
import { PasswordFields, passwordOk, setLogoutHandler, setMe, useMe } from "./session"
import { set } from "./store"

/** Thẻ giữa trang có logo, dùng cho khởi tạo, đăng nhập, đổi mật khẩu */
function AuthCard({ title, children, footer, wide }: { title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <div className="bg-background flex min-h-svh flex-col">
      <div className="bg-primary h-2" />
      <div className="flex flex-1 items-center justify-center p-4">
        <Card className={`w-full ${wide ? "max-w-lg" : "max-w-sm"}`}>
          <CardHeader className="items-center text-center">
            <img src={logo} alt="EVNGENCO1 – Công ty Thủy điện Đồng Nai" className="mx-auto h-28 w-auto" />
            <CardTitle className="text-primary text-lg uppercase">Chấm điểm An toàn</CardTitle>
            <CardDescription>{title}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
          {footer && <CardFooter className="text-muted-foreground justify-center text-center text-xs">{footer}</CardFooter>}
        </Card>
      </div>
      <Toaster richColors position="top-center" />
    </div>
  )
}

const ErrorBox = ({ msg }: { msg?: string }) => msg ? <Alert variant="destructive"><AlertTriangle /><AlertDescription>{msg}</AlertDescription></Alert> : null

/** F20: lần đầu mở ứng dụng, chưa có tài khoản nào */
function Setup({ done }: { done: () => void }) {
  const [f, setF] = useState({ code: "", name: "", title: "Chuyên viên IT", dept_name: "Phòng Kỹ thuật – An toàn" })
  const [p1, setP1] = useState("")
  const [p2, setP2] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const ok = f.code.trim() && f.name.trim() && passwordOk(p1, p2)
  const save = async () => {
    setBusy(true); setErr(undefined)
    try { await api.setup({ ...f, password: p1 }); done() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  const input = (k: keyof typeof f, label: string, ph?: string) => (
    <Field><FieldLabel>{label}</FieldLabel><Input value={f[k]} placeholder={ph} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
  )
  return (
    <AuthCard wide title="Tạo tài khoản quản trị viên" footer="Màn hình này chỉ hiện một lần, khi hệ thống chưa có tài khoản nào.">
      <FieldGroup>
        <Alert><ShieldCheck /><AlertDescription>Người này được thêm vào danh sách nhân viên và có toàn quyền quản trị.</AlertDescription></Alert>
        <div className="grid grid-cols-2 gap-3">
          {input("code", "Mã NV (tên đăng nhập)", "IT01")}
          {input("name", "Họ tên", "Trần Văn IT")}
          {input("title", "Chức vụ")}
          {input("dept_name", "Phòng")}
        </div>
        <PasswordFields p1={p1} p2={p2} setP1={setP1} setP2={setP2} label="Mật khẩu" />
        <ErrorBox msg={err} />
        <Button disabled={!ok || busy} onClick={save}>{busy && <Spinner />} Tạo và vào hệ thống</Button>
      </FieldGroup>
    </AuthCard>
  )
}

function Login({ notice, done }: { notice?: string; done: () => void }) {
  const [code, setCode] = useState("")
  const [pass, setPass] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr(undefined)
    try { await api.login(code.trim(), pass); done() } catch (x) { setErr((x as Error).message); setPass("") } finally { setBusy(false) }
  }
  return (
    <AuthCard title="Đăng nhập bằng mã nhân viên" footer="Quên mật khẩu? Liên hệ quản trị viên để được đặt lại.">
      <form onSubmit={submit}>
        <FieldGroup>
          {notice && !err && <Alert><Info /><AlertDescription>{notice}</AlertDescription></Alert>}
          <ErrorBox msg={err} />
          <Field><FieldLabel>Mã nhân viên</FieldLabel><Input autoFocus autoComplete="username" value={code} onChange={(e) => setCode(e.target.value)} /></Field>
          <Field><FieldLabel>Mật khẩu</FieldLabel><Input type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></Field>
          <Button type="submit" disabled={!code.trim() || !pass || busy}>{busy ? <Spinner /> : <LogIn />} Đăng nhập</Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}

/** Lần đầu đăng nhập hoặc vừa được đặt lại mật khẩu: bắt buộc đổi */
function ForceChange({ me, done, logout }: { me: Me; done: () => void; logout: () => void }) {
  const [p1, setP1] = useState("")
  const [p2, setP2] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string>()
  const save = async () => {
    setBusy(true); setErr(undefined)
    try { await api.changePassword("", p1); done() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <AuthCard title={`Xin chào ${me.name}. Hãy đặt mật khẩu mới trước khi dùng hệ thống.`}
      footer={<button type="button" className="underline" onClick={logout}>Đăng xuất</button>}>
      <FieldGroup>
        <PasswordFields p1={p1} p2={p2} setP1={setP1} setP2={setP2} />
        <ErrorBox msg={err} />
        <Button disabled={!passwordOk(p1, p2) || busy} onClick={save}>{busy && <Spinner />} Lưu và vào hệ thống</Button>
      </FieldGroup>
    </AuthCard>
  )
}

/** Màn hình gốc: chọn khởi tạo / đăng nhập / đổi mật khẩu / ứng dụng */
export function Root() {
  const [stage, setStage] = useState<"loading" | "setup" | "login" | "app" | "error">("loading")
  const [notice, setNotice] = useState<string>()
  const [error, setError] = useState<string>()
  const me = useMe()

  const load = async () => {
    setStage("loading")
    try {
      if ((await api.setupNeeded()).needed) { setStage("setup"); return }
      try {
        const m = await api.me()
        // Người khác đăng nhập trên cùng máy: bỏ bộ lọc cũ
        set({ deptId: "all", grade: "all", search: "", empId: undefined, tru: undefined })
        setMe(m); setNotice(undefined); setStage("app")
      } catch { setMe(undefined); setStage("login") }
    } catch (x) { setError((x as Error).message); setStage("error") }
  }

  const doLogout = (msg?: string) => {
    api.logout().catch(() => {})
    setMe(undefined); setNotice(msg); setStage("login")
  }

  setLogoutHandler(doLogout)

  useEffect(() => {
    setUnauthorizedHandler((msg) => { setMe(undefined); setNotice(msg); setStage("login") })
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Tự đăng xuất khi không thao tác: hỏi máy chủ khi đã yên lặng đủ lâu, máy chủ quyết định
  useEffect(() => {
    if (stage !== "app" || !me || me.must_change) return
    let last = Date.now()
    let idleMin = 30
    api.settings().then((s) => { idleMin = s.idle_min }).catch(() => {})
    const touch = () => { last = Date.now() }
    const evs = ["mousedown", "keydown", "touchstart", "scroll"]
    evs.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    // Hỏi xong thì đếm lại từ đầu, để chính lần hỏi này không giữ phiên sống mãi
    const t = window.setInterval(() => {
      if (Date.now() - last > idleMin * 60_000) { last = Date.now(); api.me().catch((x: Error) => doLogout(x.message)) }
    }, 30_000)
    return () => { evs.forEach((e) => window.removeEventListener(e, touch)); window.clearInterval(t) }
  }, [stage, me])

  if (stage === "loading") return <div className="flex min-h-svh items-center justify-center"><Spinner className="size-8" /></div>
  if (stage === "error") return (
    <AuthCard title="Không kết nối được máy chủ">
      <FieldGroup><ErrorBox msg={error} /><Button onClick={load}>Thử lại</Button></FieldGroup>
    </AuthCard>
  )
  if (stage === "setup") return <Setup done={load} />
  if (stage === "login" || !me) return <Login notice={notice} done={load} />
  if (me.must_change) return <ForceChange me={me} done={load} logout={() => doLogout()} />
  return <AppShell key={me.account_id} config={makeConfig(me)} />
}
