import { createRoot } from "react-dom/client"
import "./index.css"
import "./theme.css"
import "./app/evn.css"
import { Root } from "./app/auth"

// Màu EVN cho cả trang đăng nhập (khung chính tự đặt lại theo bố cục đã chọn)
document.body.dataset.style ??= "a"
createRoot(document.getElementById("root")!).render(<Root />)
