import { useState } from "react"
import { AlertTriangle, LogIn } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { go, type ScreenProps } from "@/shell/types"
import logo from "@/assets/logo-full.png"
import { PasswordFields } from "./dialogs"

/** Đăng nhập; lần đầu bắt buộc đổi mật khẩu */
export function DangNhap(_: ScreenProps) {
  const [step, setStep] = useState<"login" | "change">("login")
  const [fails, setFails] = useState(0)
  const [user, setUser] = useState("NV002")
  const [pass, setPass] = useState("")
  const [p1, setP1] = useState("")
  const [p2, setP2] = useState("")
  const weak = p1.length > 0 && (p1.length < 8 || !/[a-zA-Z]/.test(p1) || !/\d/.test(p1))
  const diff = p2.length > 0 && p1 !== p2
  const login = () => { if (pass === "sai") setFails((f) => f + 1); else setStep("change") }

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <div className="bg-primary h-2" />
      <div className="flex flex-1 items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader className="items-center text-center">
            <img src={logo} alt="EVNGENCO1 – Công ty Thủy điện Đồng Nai" className="mx-auto h-32 w-auto" />
            <CardTitle className="text-primary text-lg uppercase">Chấm điểm An toàn</CardTitle>
            <CardDescription>{step === "login" ? "Đăng nhập bằng mã nhân viên" : "Lần đầu đăng nhập: hãy đặt mật khẩu mới"}</CardDescription>
          </CardHeader>
          <CardContent>
            {step === "login" ? (
              <FieldGroup>
                {fails > 0 && fails < 5 && <Alert variant="destructive"><AlertTriangle /><AlertDescription>Sai mật khẩu. Còn {5 - fails} lần thử trước khi tài khoản bị khóa 15 phút.</AlertDescription></Alert>}
                {fails >= 5 && <Alert variant="destructive"><AlertTriangle /><AlertDescription>Tài khoản tạm khóa 15 phút do nhập sai 5 lần.</AlertDescription></Alert>}
                <Field><FieldLabel>Mã nhân viên</FieldLabel><Input value={user} onChange={(e) => setUser(e.target.value)} /></Field>
                <Field><FieldLabel>Mật khẩu</FieldLabel><Input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Gõ “sai” để thử báo lỗi" /></Field>
                <Button disabled={fails >= 5} onClick={login}><LogIn /> Đăng nhập</Button>
              </FieldGroup>
            ) : (
              <FieldGroup>
                <PasswordFields p1={p1} p2={p2} setP1={setP1} setP2={setP2} weak={weak} diff={diff} />
                <Button disabled={!p1 || !p2 || weak || diff} onClick={() => go(user.startsWith("NV") ? "cua-toi" : "bang-diem")}>Lưu và vào hệ thống</Button>
              </FieldGroup>
            )}
          </CardContent>
          <CardFooter className="text-muted-foreground justify-center text-xs">Quên mật khẩu? Liên hệ quản trị viên để được đặt lại.</CardFooter>
        </Card>
      </div>
    </div>
  )
}
