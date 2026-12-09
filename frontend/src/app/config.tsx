import { useState } from "react"
import { AlertTriangle, ChevronDown, ClipboardList, Gauge, KeyRound, ListChecks, LogOut, ShieldCheck, Table2, UserCog, UserRound } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { go, type AppConfig, type Screen, type UserMenuProps } from "@/shell/types"
import logo from "@/assets/logo-mark.png"
import type { Me, Perm } from "./api"
import { logout, useMe } from "./session"
import { BangDiem } from "./BangDiem"
import { CuaToi } from "./CuaToi"
import { DanhMuc } from "./DanhMuc"
import { LuotTru } from "./LuotTru"
import { ChiTiet } from "./NhanVien"
import { QuanTri } from "./QuanTri"
import { PasswordDialog, TruDiemDialog } from "./dialogs"
import { savedLayout, saveLayout } from "./store"

function UserMenu({ variants, variant, setVariant }: UserMenuProps) {
  const me = useMe()
  const [pw, setPw] = useState(false)
  if (!me) return null
  const self = me.perms.includes("self")
  const manages = me.perms.some((p) => p !== "self")
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1.5 hover:text-white"><UserRound className="size-3.5" /> {me.name} · {me.group} <ChevronDown className="size-3" /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal"><div className="font-medium">{me.name}</div><div className="text-muted-foreground text-xs">{me.code} · {me.dept_name}</div></DropdownMenuLabel>
          <DropdownMenuSeparator />
          {self && manages && <DropdownMenuItem onSelect={() => go("cua-toi")}><Gauge /> Điểm của tôi</DropdownMenuItem>}
          <DropdownMenuItem onSelect={() => setPw(true)}><KeyRound /> Đổi mật khẩu</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => logout()}><LogOut /> Đăng xuất</DropdownMenuItem>
          {manages && <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Bố cục màn hình</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={variant.id} onValueChange={(v) => { saveLayout(v); setVariant(v) }}>
              {variants.map((v) => <DropdownMenuRadioItem key={v.id} value={v.id}>{v.label}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </>}
        </DropdownMenuContent>
      </DropdownMenu>
      <PasswordDialog open={pw} onClose={() => setPw(false)} />
    </>
  )
}

function NoAccess() {
  return <Alert><AlertTriangle /><AlertDescription>Tài khoản của bạn chưa được cấp chức năng nào. Hãy liên hệ quản trị viên.</AlertDescription></Alert>
}

/** Màn hình nào cần quyền nào (có một trong các quyền là thấy) */
const SCREENS: (Screen & { need: Perm[] })[] = [
  { id: "bang-diem", label: "Bảng điểm", icon: Table2, component: BangDiem, need: ["view-all", "view-dept"] },
  { id: "luot-tru", label: "Lượt trừ", icon: ListChecks, component: LuotTru, need: ["view-all", "view-dept"] },
  { id: "danh-muc", label: "Danh mục", icon: ClipboardList, component: DanhMuc, need: ["staff", "criteria"] },
  { id: "quan-tri", label: "Quản trị", icon: UserCog, component: QuanTri, need: ["users", "log"] },
  { id: "cua-toi", label: "Điểm của tôi", icon: Gauge, component: CuaToi, need: ["self"] },
  { id: "chi-tiet", label: "Chi tiết nhân viên", icon: UserRound, component: ChiTiet, parent: "bang-diem", need: ["view-all", "view-dept"] },
]

export function makeConfig(me: Me): AppConfig {
  const has = (need: Perm[]) => need.some((p) => me.perms.includes(p))
  const screens: Screen[] = SCREENS.filter((s) => has(s.need))
  if (!screens.length) screens.push({ id: "khong-quyen", label: "Trang chủ", icon: ShieldCheck, component: NoAccess })
  // Người quản lý mở Điểm của tôi từ menu tài khoản, không chiếm chỗ trên thanh menu
  const manages = screens.some((s) => s.id !== "cua-toi" && !s.parent)
  return {
    name: "Chấm điểm An toàn",
    subtitle: "EVNGENCO1 · Công ty Thủy điện Đồng Nai",
    icon: ShieldCheck,
    logo,
    userMenu: UserMenu,
    overlay: me.perms.includes("deduct") ? TruDiemDialog : undefined,
    initialVariant: savedLayout,
    screens: screens.map((s) => (s.id === "cua-toi" && manages ? { ...s, hidden: true } : s)),
    variants: [
      { id: "a", label: "A · Bảng điểm", layout: "topbar" },
      { id: "b", label: "B · Danh sách + chi tiết", layout: "sidebar" },
      { id: "c", label: "C · Thẻ phòng ban", layout: "tabs" },
    ],
  }
}
