import type { ComponentType } from "react"
import type { LucideIcon } from "lucide-react"

export type Layout = "sidebar" | "topbar" | "tabs"
export type Variant = { id: "a" | "b" | "c"; label: string; layout: Layout }
export type ScreenProps = { variant: Variant }
export type Screen = {
  id: string; label: string; icon: LucideIcon; component: ComponentType<ScreenProps>
  /** Màn hình con (chi tiết, thêm, sửa): không lên menu, menu vẫn sáng ở màn hình cha */
  parent?: string
  /** Không lên menu (ví dụ đăng nhập) */
  hidden?: boolean
  /** Hiện toàn trang, không có khung (ví dụ đăng nhập) */
  bare?: boolean
}
export type AppConfig = {
  name: string; subtitle?: string; icon: LucideIcon; logo?: string; screens: Screen[]; variants: Variant[]
  /** Góc phải đầu trang (tài khoản đang đăng nhập); nhận cách đổi bố cục */
  userMenu?: ComponentType<UserMenuProps>
  /** Bố cục mở lần đầu (ví dụ lựa chọn đã nhớ) */
  initialVariant?: () => string | undefined
  /** Thành phần nổi dùng chung, ví dụ hộp thoại mở được từ nhiều màn hình */
  overlay?: ComponentType
}

export type UserMenuProps = { variants: Variant[]; variant: Variant; setVariant: (id: string) => void }

/** Chuyển màn hình từ bất kỳ đâu */
export const go = (screenId: string) => { location.hash = screenId }
