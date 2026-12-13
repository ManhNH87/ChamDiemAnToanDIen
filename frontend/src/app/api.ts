// Gọi máy chủ: mọi đường dẫn nằm dưới /api. Lỗi trả về câu tiếng Việt để hiện cho người dùng.

export type Dept = { id: number; name: string; active_count: number; head_id: number | null; head_code: string | null; head_name: string | null }
export type Employee = { id: number; code: string; name: string; dept_id: number; dept_name: string; title: string; joined: string | null; active: boolean; has_account?: boolean }
export type Scope = "CA_NHAN" | "DON_VI" | "CONG_TY"
export type LdMode = "MANDATORY" | "OPTIONAL" | "NONE"
export type Rule = "STANDARD" | "PROGRESSIVE_STEP_1" | "PROGRESSIVE_STEP_2" | "PROGRESSIVE_STEP_3" | "SUSPEND_HTNV_3_6_MONTHS" | "CUSTOM_SCORE_10_100"
/** points = atd = điểm trừ ATĐ; dept_id null = bộ tiêu chí chung */
export type Criterion = {
  id: number; dept_id: number | null; common: boolean; code: string; content: string; group: string; points: number; atd: number; htnv: number; active: boolean
  origin_code: string; business: string; scopes: Scope[]; target: string; unit: string; ld_mode: LdMode; ld_desc: string
  rule: Rule; rule_desc: string; tech_note: string; lead_allowed: boolean; unit_only: boolean; kpi: boolean
}
export type Kind = "personal" | "lead" | "collective"
export type Deduction = {
  id: number; kind: Kind; kind_label: string; parent_id: number | null; of_code: string | null; of_name: string | null
  employee_id: number | null; employee_code: string | null; employee_name: string; dept_id: number; dept_name: string
  atd: number; htnv: number; kpi: boolean; bb_no: string | null; bb_text: string | null; cut_months: number | null
  code: string; content: string; points: number; date: string; note: string; photo: boolean; by: string
  status: "active" | "cancelled"; cancel_reason: string | null; cancelled_by: string | null; locked: boolean
  feedback: Feedback | null; can_cancel: boolean; can_reply: boolean; can_feedback: boolean
}
export type Feedback = { text: string; at: string | null; reply: "keep" | "cancel" | null; reply_reason: string | null; replied_by: string | null }
export type Grade = "good" | "fair" | "warn"
export type Scores = { count: number; lost: number; score: number; grade: Grade; atd: number; lost_atd: number; grade_atd: Grade; htnv: number; lost_htnv: number; grade_htnv: Grade; cut: boolean }
export type ScoreRow = Scores & { employee: Employee }
export type Collective = { dept_id: number; dept_name: string; count: number; atd: number; htnv: number; grade_atd: Grade; grade_htnv: Grade }
export type Settings = { start: number; good: number; fair: number; lien_doi: number; max_fail: number; lock_min: number; idle_min: number }
export type Board = { month: string; locked: boolean; settings: Settings; rows: ScoreRow[]; collective: Collective[] }
export type Summary = ScoreRow & { month: string; locked: boolean; history: (Omit<ScoreRow, "employee"> & { month: string })[]; deductions: Deduction[] }
export type Meta = { today: string; current_month: string; months: string[] }
export type Perm = "view-all" | "view-dept" | "deduct" | "cancel-own" | "reply" | "edit-locked" | "staff" | "criteria" | "export" | "users" | "log" | "self"
export type Me = { account_id: number; employee_id: number; code: string; name: string; dept_name: string; group: string; perms: Perm[]; dept_ids: number[]; must_change: boolean }
export type AccountState = "ok" | "locked" | "temp-locked" | "must-change"
export type Account = { id: number; employee_id: number; code: string; name: string; dept_name: string; group_id: number; group_name: string; dept_ids: number[]; dept_names: string[]; last_login: string | null; state: AccountState }
export type Group = { id: number; name: string; key: string | null; perms: Perm[]; members: number }
export type LogRow = { at: string; who: string; action: string; detail: string }
export type ImportResult = { added: number; updated: number; errors: string[]; total?: number }
export type Preview = {
  criterion: Criterion; dept_id: number; dept_name: string; head: { id: number; code: string; name: string } | null; rate: number
  progressive: { criterion: Criterion; message: string } | null; warnings: string[]
}
export type DeductIn = {
  criterion_id: number; date: string; employee_id?: number; dept_id?: number; note: string; confirm_duplicate: boolean; photo?: File | null
  lead?: boolean; collective?: boolean; custom_points?: number; bb_no?: string; bb_text?: string; cut_months?: number
}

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
  setHead: (id: number, headId: number | null) => request<Dept>(`/depts/${id}/head`, json("PUT", { head_id: headId })),

  employees: (includeLeft = false) => request<Employee[]>(`/employees${q({ include_left: includeLeft })}`),
  saveEmployee: (body: { code: string; name: string; dept_id: number; title: string; joined: string | null }, id?: number) =>
    request<Employee>(id ? `/employees/${id}` : "/employees", json(id ? "PUT" : "POST", body)),
  leave: (id: number) => request<Employee>(`/employees/${id}/leave`, { method: "POST" }),
  comeBack: (id: number) => request<Employee>(`/employees/${id}/return`, { method: "POST" }),
  importEmployees: (file: File) => { const f = new FormData(); f.append("file", file); return request<ImportResult>("/employees/import", { method: "POST", body: f }) },

  criteria: (deptId: number) => request<Criterion[]>(`/criteria${q({ dept_id: deptId })}`),
  commonCriteria: () => request<Criterion[]>("/criteria/common"),
  criteriaForDeduct: (deptId: number) => request<Criterion[]>(`/criteria/for-deduct${q({ dept_id: deptId })}`),
  importCommon: (file: File) => { const f = new FormData(); f.append("file", file); return request<ImportResult>("/criteria/common/import", { method: "POST", body: f }) },
  saveCriterion: (body: { dept_id: number; code: string; content: string; group: string; points: number; htnv: number }, id?: number) =>
    request<Criterion>(id ? `/criteria/${id}` : "/criteria", json(id ? "PUT" : "POST", body)),
  setCriterionActive: (id: number, active: boolean) => request<Criterion>(`/criteria/${id}/active${q({ active })}`, { method: "POST" }),
  importCriteria: (deptId: number, file: File) => {
    const f = new FormData(); f.append("dept_id", String(deptId)); f.append("file", file)
    return request<ImportResult>("/criteria/import", { method: "POST", body: f })
  },

  deductions: (month: string, deptId?: number) => request<Deduction[]>(`/deductions${q({ month, dept_id: deptId })}`),
  feedback: (id: number, text: string) => request<Deduction>(`/deductions/${id}/feedback`, json("POST", { text })),
  reply: (id: number, choice: "keep" | "cancel", reason: string) => request<Deduction>(`/deductions/${id}/reply`, json("POST", { choice, reason })),
  preview: (p: { criterion_id: number; date: string; employee_id?: number; dept_id?: number }) => request<Preview>(`/deductions/preview${q(p)}`),
  deduct: (body: DeductIn) => {
    const f = new FormData()
    for (const [k, v] of Object.entries(body)) {
      if (v === undefined || v === null || v === "") continue
      f.append(k, v instanceof File ? v : String(v))
    }
    return request<Deduction & { warnings: string[] }>("/deductions", { method: "POST", body: f })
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
  commonTemplate: "/api/criteria/common/template",
}
