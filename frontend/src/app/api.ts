// Gọi máy chủ: mọi đường dẫn nằm dưới /api. Lỗi trả về câu tiếng Việt để hiện cho người dùng.

export type Dept = { id: number; name: string; active_count: number }
export type Employee = { id: number; code: string; name: string; dept_id: number; dept_name: string; title: string; joined: string | null; active: boolean; has_account?: boolean }
export type Criterion = { id: number; dept_id: number; code: string; content: string; group: string; points: number; active: boolean }
export type Deduction = {
  id: number; employee_id: number; employee_code: string; employee_name: string; dept_id: number
  code: string; content: string; points: number; date: string; note: string; photo: boolean; by: string
  status: "active" | "cancelled"; cancel_reason: string | null; cancelled_by: string | null; locked: boolean
  feedback: Feedback | null; can_cancel: boolean; can_reply: boolean; can_feedback: boolean
}
export type Feedback = { text: string; at: string | null; reply: "keep" | "cancel" | null; reply_reason: string | null; replied_by: string | null }
export type Grade = "good" | "fair" | "warn"
export type ScoreRow = { employee: Employee; count: number; lost: number; score: number; grade: Grade }
export type Settings = { start: number; good: number; fair: number; max_fail: number; lock_min: number; idle_min: number }
export type Board = { month: string; locked: boolean; settings: Settings; rows: ScoreRow[] }
export type Summary = ScoreRow & { month: string; locked: boolean; history: (Omit<ScoreRow, "employee"> & { month: string })[]; deductions: Deduction[] }
export type Meta = { today: string; current_month: string; months: string[] }
export type Perm = "view-all" | "view-dept" | "deduct" | "cancel-own" | "reply" | "edit-locked" | "staff" | "criteria" | "export" | "users" | "log" | "self"
export type Me = { account_id: number; employee_id: number; code: string; name: string; dept_name: string; group: string; perms: Perm[]; dept_ids: number[]; must_change: boolean }
export type AccountState = "ok" | "locked" | "temp-locked" | "must-change"
export type Account = { id: number; employee_id: number; code: string; name: string; dept_name: string; group_id: number; group_name: string; dept_ids: number[]; dept_names: string[]; last_login: string | null; state: AccountState }
export type Group = { id: number; name: string; key: string | null; perms: Perm[]; members: number }
export type LogRow = { at: string; who: string; action: string; detail: string }
export type ImportResult = { added: number; updated: number; errors: string[] }

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) { super(message); this.status = status }
}

/** Khi máy chủ báo chưa đăng nhập / hết phiên: màn hình gốc chuyển về trang đăng nhập */
let onUnauthorized: ((msg: string) => void) | undefined
export const setUnauthorizedHandler = (f: (msg: string) => void) => { onUnauthorized = f }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, init)
  } catch {
    throw new ApiError("Không kết nối được máy chủ. Kiểm tra ứng dụng còn đang chạy.", 0)
  }
  if (!res.ok) {
    let msg = `Có lỗi xảy ra (mã ${res.status}).`
    try {
      const body = await res.json()
      if (typeof body.detail === "string") msg = body.detail
      else if (Array.isArray(body.detail)) msg = "Thông tin nhập chưa đúng, hãy kiểm tra lại các ô."
    } catch { /* không phải JSON */ }
    if (res.status === 401 && !["/login", "/me", "/password"].includes(path)) onUnauthorized?.(msg)
    throw new ApiError(msg, res.status)
  }
  return res.json() as Promise<T>
}

const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
const q = (params: Record<string, string | number | boolean | undefined>) =>
  "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString()

export const api = {
  meta: () => request<Meta>("/meta"),
  depts: () => request<Dept[]>("/depts"),
  saveDept: (name: string, id?: number) => request<Dept>(id ? `/depts/${id}` : "/depts", json(id ? "PUT" : "POST", { name })),

  employees: (includeLeft = false) => request<Employee[]>(`/employees${q({ include_left: includeLeft })}`),
  saveEmployee: (body: { code: string; name: string; dept_id: number; title: string; joined: string | null }, id?: number) =>
    request<Employee>(id ? `/employees/${id}` : "/employees", json(id ? "PUT" : "POST", body)),
  leave: (id: number) => request<Employee>(`/employees/${id}/leave`, { method: "POST" }),
  comeBack: (id: number) => request<Employee>(`/employees/${id}/return`, { method: "POST" }),
  importEmployees: (file: File) => { const f = new FormData(); f.append("file", file); return request<ImportResult>("/employees/import", { method: "POST", body: f }) },

  criteria: (deptId: number) => request<Criterion[]>(`/criteria${q({ dept_id: deptId })}`),
  saveCriterion: (body: { dept_id: number; code: string; content: string; group: string; points: number }, id?: number) =>
    request<Criterion>(id ? `/criteria/${id}` : "/criteria", json(id ? "PUT" : "POST", body)),
  setCriterionActive: (id: number, active: boolean) => request<Criterion>(`/criteria/${id}/active${q({ active })}`, { method: "POST" }),
  importCriteria: (deptId: number, file: File) => {
    const f = new FormData(); f.append("dept_id", String(deptId)); f.append("file", file)
    return request<ImportResult>("/criteria/import", { method: "POST", body: f })
  },

  deductions: (month: string, deptId?: number) => request<Deduction[]>(`/deductions${q({ month, dept_id: deptId })}`),
  feedback: (id: number, text: string) => request<Deduction>(`/deductions/${id}/feedback`, json("POST", { text })),
  reply: (id: number, choice: "keep" | "cancel", reason: string) => request<Deduction>(`/deductions/${id}/reply`, json("POST", { choice, reason })),
  deduct: (body: { employee_id: number; criterion_id: number; date: string; note: string; confirm_duplicate: boolean; photo?: File | null }) => {
    const f = new FormData()
    f.append("employee_id", String(body.employee_id)); f.append("criterion_id", String(body.criterion_id))
    f.append("date", body.date); f.append("note", body.note); f.append("confirm_duplicate", String(body.confirm_duplicate))
    if (body.photo) f.append("photo", body.photo)
    return request<Deduction>("/deductions", { method: "POST", body: f })
  },
  cancel: (id: number, reason: string) => request<Deduction>(`/deductions/${id}/cancel`, json("POST", { reason })),
  photoUrl: (id: number) => `/api/deductions/${id}/photo`,

  board: (month: string) => request<Board>(`/board${q({ month })}`),
  summary: (empId: number, month: string) => request<Summary>(`/employees/${empId}/summary${q({ month })}`),
  mySummary: (month: string) => request<Summary>(`/me/summary${q({ month })}`),
  settings: () => request<Settings>("/settings"),
  saveSettings: (s: Settings) => request<Settings>("/settings", json("PUT", s)),

  // Đăng nhập, tài khoản
  setupNeeded: () => request<{ needed: boolean }>("/setup"),
  setup: (body: { code: string; name: string; title: string; dept_name: string; password: string }) => request<{ ok: boolean }>("/setup", json("POST", body)),
  login: (code: string, password: string) => request<{ ok: boolean; must_change: boolean }>("/login", json("POST", { code, password })),
  logout: () => request<{ ok: boolean }>("/logout", { method: "POST" }),
  me: () => request<Me>("/me"),
  changePassword: (old: string, nw: string) => request<{ ok: boolean }>("/password", json("POST", { old, new: nw })),

  accounts: () => request<Account[]>("/accounts"),
  createAccount: (body: { employee_id: number; group_id: number; dept_ids: number[]; password: string }) => request<Account>("/accounts", json("POST", body)),
  updateAccount: (id: number, body: { group_id: number; dept_ids: number[] }) => request<Account>(`/accounts/${id}`, json("PUT", body)),
  resetPassword: (id: number, password: string) => request<Account>(`/accounts/${id}/reset`, json("POST", { password })),
  lockAccount: (id: number, locked: boolean) => request<Account>(`/accounts/${id}/lock${q({ locked })}`, { method: "POST" }),
  bulkAccounts: (password: string) => request<{ created: number }>("/accounts/bulk", json("POST", { password })),
  perms: () => request<{ id: Perm; label: string }[]>("/perms"),
  groups: () => request<Group[]>("/groups"),
  saveGroup: (body: { name: string; perms: Perm[] }, id?: number) => request<Group>(id ? `/groups/${id}` : "/groups", json(id ? "PUT" : "POST", body)),
  logs: (action?: string) => request<{ actions: string[]; rows: LogRow[] }>(`/logs${q({ action })}`),

  employeeTemplate: "/api/employees/template",
  criteriaTemplate: "/api/criteria/template",
}
