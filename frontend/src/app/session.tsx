import { useSyncExternalStore } from "react"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { Me, Perm } from "./api"

// ---- Người đang đăng nhập (dùng ở mọi màn hình) ----
let current: Me | undefined
const subs = new Set<() => void>()
export const setMe = (m: Me | undefined) => { current = m; subs.forEach((f) => f()) }
export const useMe = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => current)
/** Có ít nhất một trong các quyền */
export const can = (...perms: Perm[]) => !!current && perms.some((p) => current!.perms.includes(p))
export const useCan = (...perms: Perm[]) => { const m = useMe(); return !!m && perms.some((p) => m.perms.includes(p)) }

// ---- Mật khẩu: ít nhất 8 ký tự, có cả chữ và số ----
export const weakPassword = (p: string) => p.length < 8 || !/\p{L}/u.test(p) || !/\d/.test(p)

export function PasswordFields({ p1, p2, setP1, setP2, label = "Mật khẩu mới" }: { p1: string; p2: string; setP1: (v: string) => void; setP2: (v: string) => void; label?: string }) {
  const weak = p1.length > 0 && weakPassword(p1)
  const diff = p2.length > 0 && p1 !== p2
  return (
    <>
      <Field data-invalid={weak || undefined}>
        <FieldLabel>{label}</FieldLabel>
        <Input type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} aria-invalid={weak || undefined} />
        {weak ? <FieldError>Cần ít nhất 8 ký tự, có cả chữ và số.</FieldError> : <FieldDescription>Ít nhất 8 ký tự, có cả chữ và số.</FieldDescription>}
      </Field>
      <Field data-invalid={diff || undefined}>
        <FieldLabel>Nhập lại mật khẩu</FieldLabel>
        <Input type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} aria-invalid={diff || undefined} />
        {diff && <FieldError>Hai lần nhập chưa giống nhau.</FieldError>}
      </Field>
    </>
  )
}
export const passwordOk = (p1: string, p2: string) => !!p1 && p1 === p2 && !weakPassword(p1)

/** Đăng xuất từ bất kỳ đâu (màn hình gốc đăng ký cách làm) */
let logoutHandler: (msg?: string) => void = () => {}
export const setLogoutHandler = (f: (msg?: string) => void) => { logoutHandler = f }
export const logout = (msg?: string) => logoutHandler(msg)
