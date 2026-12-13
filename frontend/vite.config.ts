import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"

// `npm run mockup` xuất giao diện mẫu thành một file HTML mở bằng bấm đúp
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === "mockup" ? [viteSingleFile()] : [])],
  // Bản mẫu (mockup) dùng màn hình mẫu GĐ3–GĐ4 thay cho ứng dụng thật
  resolve: { alias: { "@entry": path.resolve(import.meta.dirname, mode === "mockup" ? "src/mockup/MockupRoot.tsx" : "src/app/auth.tsx"), "@": path.resolve(import.meta.dirname, "src") } },
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
  build: mode === "mockup" ? { outDir: "../mockup", emptyOutDir: true, assetsInlineLimit: 100000000 } : {},
}))
