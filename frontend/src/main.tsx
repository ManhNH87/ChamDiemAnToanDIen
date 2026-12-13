import { createRoot } from "react-dom/client"
import "./index.css"
import "./theme.css"
import "./app/evn.css"
// Bản thật: ứng dụng; `npm run mockup`: giao diện mẫu GĐ3–GĐ4 (xem vite.config.ts)
import { Root } from "@entry"

// Màu EVN cho cả trang đăng nhập (khung chính tự đặt lại theo bố cục đã chọn)
document.body.dataset.style ??= "a"
createRoot(document.getElementById("root")!).render(<Root />)
