// Gọi máy chủ: mọi đường dẫn nằm dưới /api. Lỗi trả về câu tiếng Việt để hiện cho người dùng.

export type Dept = { id: number; name: string; active_count: number }
export type Employee = { id: number; code: string; name: string; dept_id: number; dept_name: string; title: string; joined: string | null; active: boolean }
export type Criterion = { id: number; dept_id: number; code: string; content: string; group: string; points: number; active: boolean }
export type Deduction = {
  id: number; employee_id: number; employee_code: string; employee_name: string; dept_id: number
  code: string; content: string; points: number; date: string; note: string; photo: boolean; by: string
  status: "active" | "cancelled"; cancel_reason: string | null; cancelled_by: string | null; locked: boolean
}
export type Grade = "good" | "fair" | "warn"
export type ScoreRow = { employee: Employee; count: number; lost: number; score: number; grade: Grade }
export type Settings = { start: number; good: number; fair: number }
export type Board = { month: string; locked: boolean; settings: Settings; rows: ScoreRow[] }
export type Summary = ScoreRow & { month: string; locked: boolean; history: (Omit<ScoreRow, "employee"> & { month: string })[]; deductions: Deduction[] }
export type Meta = { today: string; current_month: string; months: string[]; actor: string }
export type ImportResult = { added: number; updated: number; errors: string[] }

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) { super(message); this.status = status }
}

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
  settings: () => request<Settings>("/settings"),
  saveSettings: (s: Settings) => request<Settings>("/settings", json("PUT", s)),

  employeeTemplate: "/api/employees/template",
  criteriaTemplate: "/api/criteria/template",
}
