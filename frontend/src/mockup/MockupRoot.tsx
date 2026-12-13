import { ClipboardList, LayoutDashboard, ShieldCheck, Table2 } from "lucide-react"
import { AppShell } from "@/shell/AppShell"
import type { AppConfig, Screen } from "@/shell/types"
import logo from "@/assets/logo-mark.png"
import { BangDiemMau, DanhMucMau, TruDiemDialog } from "./Screens"
import { ROLE_LABEL, TongQuan, useM } from "./TongQuan"

// Giao diện mẫu GĐ3–GĐ4: chỉ có trong file mockup/index.html, không vào ứng dụng thật
export function Root() {
  const { role } = useM()
  const screens: Screen[] = [
    { id: "tong-quan", label: "Tổng quan", icon: LayoutDashboard, component: TongQuan },
    ...(role !== "nv" ? [{ id: "bang-diem", label: "Bảng điểm", icon: Table2, component: BangDiemMau }] : []),
    ...(role === "bgd" ? [{ id: "danh-muc", label: "Danh mục", icon: ClipboardList, component: DanhMucMau }] : []),
  ]
  const config: AppConfig = {
    name: "Chấm điểm An toàn",
    subtitle: "EVNGENCO1 · Công ty Thủy điện Đồng Nai",
    icon: ShieldCheck,
    logo,
    screens,
    overlay: role !== "nv" ? TruDiemDialog : undefined,
    userMenu: () => <span>Bản mẫu · {ROLE_LABEL[role]}</span>,
    variants: [{ id: "a", label: "A", layout: "topbar" }],
  }
  return <AppShell key={role} config={config} />
}
