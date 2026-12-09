import { useEffect, useState } from "react"
import { Toaster } from "sonner"
import { Button } from "@/components/ui/button"
import { TooltipProvider } from "@/components/ui/tooltip"
import { go, type AppConfig } from "./types"

// Khung trang kiểu cổng thông tin EVN: dải trên mỏng, đầu trang trắng có logo, thanh menu xanh.
// Nội dung khai báo trong src/app/config.tsx
export function AppShell({ config }: { config: AppConfig }) {
  const asked = new URLSearchParams(location.search).get("v")
  const [variantId, setVariantId] = useState(asked ?? config.initialVariant?.() ?? config.variants[0].id)
  const [hash, setHash] = useState(location.hash.slice(1))
  const variant = config.variants.find((v) => v.id === variantId) ?? config.variants[0]
  const screen = config.screens.find((s) => s.id === hash) ?? config.screens.find((s) => !s.bare) ?? config.screens[0]
  const menu = config.screens.filter((s) => !s.hidden && !s.parent && !s.bare)
  const activeId = screen.parent ?? screen.id

  useEffect(() => {
    const onHash = () => { setHash(location.hash.slice(1)); window.scrollTo(0, 0) }
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])
  useEffect(() => {
    document.body.dataset.style = variant.id
    document.title = config.name
  }, [variant.id, config.name])

  const Overlay = config.overlay
  const UserMenu = config.userMenu
  const extras = <>{Overlay && <Overlay />}<Toaster richColors position="top-center" /></>

  if (screen.bare) return <TooltipProvider><screen.component variant={variant} />{extras}</TooltipProvider>

  // Không có menu tài khoản thì hiện nút đổi bố cục trên đầu trang
  const switcher = !UserMenu && config.variants.length > 1 && (
    <div className="flex items-center gap-1 rounded-md border border-dashed px-2 py-1 text-xs">
      <span className="text-muted-foreground">Bố cục:</span>
      {config.variants.map((v) => (
        <Button key={v.id} size="xs" variant={v.id === variant.id ? "default" : "ghost"} onClick={() => setVariantId(v.id)}>{v.label}</Button>
      ))}
    </div>
  )

  const body = <main className="@container/main flex min-w-0 flex-1 flex-col gap-5 p-4 lg:p-6"><screen.component variant={variant} /></main>

  const navItem = (s: (typeof menu)[number], dark: boolean) => {
    const on = s.id === activeId
    return (
      <button key={s.id} type="button" onClick={() => go(s.id)}
        className={dark
          ? `flex items-center gap-2 border-b-[3px] px-4 py-3 text-sm font-semibold uppercase tracking-wide text-white transition-colors ${on ? "border-[var(--evn-red)] bg-white/10" : "border-transparent hover:bg-white/10"}`
          : `flex items-center gap-2 border-b-[3px] px-4 py-2.5 text-sm font-semibold transition-colors ${on ? "border-[var(--evn-red)] text-primary" : "text-muted-foreground hover:text-primary border-transparent"}`}>
        <s.icon className="size-4" />{s.label}
      </button>
    )
  }

  return (
    <TooltipProvider>
      <div className="bg-background flex min-h-svh flex-col">
        {/* Dải trên */}
        <div className="bg-[var(--evn-navy)] text-white/85">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-1 text-xs lg:px-6">
            <span className="first-letter:uppercase">{new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}</span>
            <span className="ml-auto">{UserMenu && <UserMenu variants={config.variants} variant={variant} setVariant={setVariantId} />}</span>
          </div>
        </div>
        {/* Đầu trang có logo */}
        <header className="bg-card border-b">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3 lg:px-6">
            <button type="button" onClick={() => go(menu[0].id)} className="flex items-center gap-3 text-left">
              {config.logo ? <img src={config.logo} alt="Logo" className="size-14 object-contain" /> : <config.icon className="text-primary size-10" />}
              <div className="leading-tight">
                {config.subtitle && <div className="text-xs font-semibold tracking-wider text-[var(--evn-red)] uppercase">{config.subtitle}</div>}
                <div className="text-primary font-heading text-xl font-bold uppercase">{config.name}</div>
              </div>
            </button>
            <div className="ml-auto">{switcher}</div>
          </div>
        </header>

        {variant.layout === "sidebar" ? (
          <div className="mx-auto flex w-full max-w-7xl flex-1">
            <nav className="bg-sidebar text-sidebar-foreground flex w-52 shrink-0 flex-col gap-0.5 py-3">
              {menu.map((s) => {
                const on = s.id === activeId
                return (
                  <button key={s.id} type="button" onClick={() => go(s.id)}
                    className={`flex items-center gap-2.5 border-l-[3px] px-4 py-2.5 text-left text-sm font-medium ${on ? "border-[var(--evn-red)] bg-sidebar-accent text-white" : "hover:bg-sidebar-accent/60 border-transparent"}`}>
                    <s.icon className="size-4" />{s.label}
                  </button>
                )
              })}
            </nav>
            {body}
          </div>
        ) : (
          <>
            <nav className={variant.layout === "topbar" ? "bg-primary shadow-sm" : "bg-card border-b"}>
              <div className="mx-auto flex max-w-7xl flex-wrap px-2 lg:px-4">{menu.map((s) => navItem(s, variant.layout === "topbar"))}</div>
            </nav>
            <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">{body}</div>
          </>
        )}
        <footer className="bg-[var(--evn-navy)] px-4 py-3 text-center text-xs text-white/70">
          {config.subtitle} · Hệ thống nội bộ, chỉ dùng trong mạng công ty
        </footer>
      </div>
      {extras}
    </TooltipProvider>
  )
}
