import { useState } from "react"
import { ChevronDown, ClipboardList, FolderCog, ListChecks, LogOut, ShieldCheck, Table2, UserRound, KeyRound } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { go, type AppConfig } from "@/shell/types"
import logo from "@/assets/logo-mark.png"
import { BangDiem } from "./BangDiem"
import { ChiTiet } from "./NhanVien"
import { CuaToi } from "./CuaToi"
import { DangNhap } from "./DangNhap"
import { DanhMuc } from "./DanhMuc"
import { LuotTru } from "./LuotTru"
import { QuanTri } from "./QuanTri"
import { PasswordDialog, TruDiemDialog } from "./dialogs"
import { ME } from "./mock"

function UserMenu() {
  const [pw, setPw] = useState(false)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1.5 hover:text-white"><UserRound className="size-3.5" /> {ME.name} · {ME.role} <ChevronDown className="size-3" /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Xem thử giao diện theo vai trò</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => go("cua-toi")}><UserRound /> Màn hình của nhân viên</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setPw(true)}><KeyRound /> Đổi mật khẩu</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => go("dang-nhap")}><LogOut /> Đăng xuất</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PasswordDialog open={pw} onClose={() => setPw(false)} />
    </>
  )
}

export const config: AppConfig = {
  name: "Chấm điểm An toàn",
  subtitle: "EVNGENCO1 · Công ty Thủy điện Đồng Nai",
  icon: ShieldCheck,
  logo,
  userMenu: UserMenu,
  overlay: TruDiemDialog,
  screens: [
    { id: "bang-diem", label: "Bảng điểm", icon: Table2, component: BangDiem },
    { id: "luot-tru", label: "Lượt trừ, phản hồi", icon: ListChecks, component: LuotTru },
    { id: "danh-muc", label: "Danh mục", icon: ClipboardList, component: DanhMuc },
    { id: "quan-tri", label: "Quản trị", icon: FolderCog, component: QuanTri },
    { id: "chi-tiet", label: "Chi tiết nhân viên", icon: UserRound, component: ChiTiet, parent: "bang-diem" },
    { id: "cua-toi", label: "Điểm của tôi", icon: UserRound, component: CuaToi, hidden: true },
    { id: "dang-nhap", label: "Đăng nhập", icon: LogOut, component: DangNhap, hidden: true, bare: true },
  ],
  variants: [
    { id: "a", label: "A · Bảng điểm", layout: "topbar" },
    { id: "b", label: "B · Danh sách + chi tiết", layout: "sidebar" },
    { id: "c", label: "C · Thẻ phòng ban", layout: "tabs" },
  ],
}
