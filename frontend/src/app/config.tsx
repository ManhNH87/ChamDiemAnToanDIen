import { ChevronDown, ClipboardList, ListChecks, Settings2, ShieldCheck, Table2, UserRound } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { AppConfig, UserMenuProps } from "@/shell/types"
import logo from "@/assets/logo-mark.png"
import { BangDiem } from "./BangDiem"
import { CaiDat } from "./CaiDat"
import { DanhMuc } from "./DanhMuc"
import { LuotTru } from "./LuotTru"
import { ChiTiet } from "./NhanVien"
import { TruDiemDialog } from "./dialogs"
import { savedLayout, saveLayout } from "./store"

// Giai đoạn 1 chưa có đăng nhập: menu tài khoản chỉ để chọn bố cục
function UserMenu({ variants, variant, setVariant }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-1.5 hover:text-white"><UserRound className="size-3.5" /> Quản trị viên <ChevronDown className="size-3" /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>Bố cục màn hình</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={variant.id} onValueChange={(v) => { saveLayout(v); setVariant(v) }}>
          {variants.map((v) => <DropdownMenuRadioItem key={v.id} value={v.id}>{v.label}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const config: AppConfig = {
  name: "Chấm điểm An toàn",
  subtitle: "EVNGENCO1 · Công ty Thủy điện Đồng Nai",
  icon: ShieldCheck,
  logo,
  userMenu: UserMenu,
  overlay: TruDiemDialog,
  initialVariant: savedLayout,
  screens: [
    { id: "bang-diem", label: "Bảng điểm", icon: Table2, component: BangDiem },
    { id: "luot-tru", label: "Lượt trừ", icon: ListChecks, component: LuotTru },
    { id: "danh-muc", label: "Danh mục", icon: ClipboardList, component: DanhMuc },
    { id: "cai-dat", label: "Cài đặt", icon: Settings2, component: CaiDat },
    { id: "chi-tiet", label: "Chi tiết nhân viên", icon: UserRound, component: ChiTiet, parent: "bang-diem" },
  ],
  variants: [
    { id: "a", label: "A · Bảng điểm", layout: "topbar" },
    { id: "b", label: "B · Danh sách + chi tiết", layout: "sidebar" },
    { id: "c", label: "C · Thẻ phòng ban", layout: "tabs" },
  ],
}
