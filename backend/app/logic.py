"""Quy tắc nghiệp vụ: tháng, điểm, xếp loại, đọc file Excel"""
import io
import re
import unicodedata
from datetime import date, datetime

from openpyxl import Workbook, load_workbook
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Deduction, Employee, Setting

DEFAULT_SETTINGS = {"start": 100.0, "good": 100.0, "fair": 80.0, "max_fail": 5.0, "lock_min": 15.0, "idle_min": 30.0}


def today() -> date:
    return date.today()


# ---- Tháng: dạng "MM/YYYY" ----
def month_of(d: date) -> str:
    return f"{d.month:02d}/{d.year}"


def month_range(month: str) -> tuple[date, date]:
    m, y = (int(x) for x in month.split("/"))
    start = date(y, m, 1)
    end = date(y + (m == 12), m % 12 + 1, 1)
    return start, end


def last_months(n: int, until: str | None = None) -> list[str]:
    m, y = (int(x) for x in (until or month_of(today())).split("/"))
    out = []
    for _ in range(n):
        out.append(f"{m:02d}/{y}")
        m, y = (12, y - 1) if m == 1 else (m - 1, y)
    return out


def is_locked(month: str) -> bool:
    """Tháng đã qua thì khóa"""
    return month != month_of(today())


def valid_month(month: str) -> bool:
    return bool(re.fullmatch(r"(0[1-9]|1[0-2])/\d{4}", month or ""))


# ---- Cài đặt, điểm, xếp loại ----
def get_settings(db: Session) -> dict[str, float]:
    s = dict(DEFAULT_SETTINGS)
    for row in db.scalars(select(Setting)):
        s[row.key] = row.value
    return s


def grade(score: float, s: dict[str, float]) -> str:
    if score >= s["good"]:
        return "good"
    if score >= s["fair"]:
        return "fair"
    return "warn"


def r1(x: float) -> float:
    return round(x + 0.0, 2)


def score_rows(db: Session, month: str, employees: list[Employee]) -> list[dict]:
    """Điểm còn lại = điểm đầu tháng − tổng điểm các lượt trừ còn hiệu lực trong tháng"""
    s = get_settings(db)
    start, end = month_range(month)
    ids = [e.id for e in employees]
    lost: dict[int, list[float]] = {i: [] for i in ids}
    if ids:
        q = select(Deduction).where(Deduction.employee_id.in_(ids), Deduction.status == "active",
                                    Deduction.date >= start, Deduction.date < end)
        for d in db.scalars(q):
            lost[d.employee_id].append(d.points)
    out = []
    for e in employees:
        total = r1(sum(lost[e.id]))
        score = r1(s["start"] - total)
        out.append({"employee": e, "count": len(lost[e.id]), "lost": total, "score": score, "grade": grade(score, s)})
    return out


# ---- Excel ----
def norm(text) -> str:
    t = str(text or "").lower().replace("đ", "d")
    t = unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]", "", t)


def parse_number(v) -> float | None:
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return float(v)
    t = str(v).strip().replace(" ", "")
    if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", t):  # 1.234,5
        t = t.replace(".", "")
    t = t.replace(",", ".")
    try:
        return float(t)
    except ValueError:
        return None


def parse_date(v) -> date | None:
    if v is None or v == "":
        return None
    if isinstance(v, datetime):
        return v.date()
    if isinstance(v, date):
        return v
    m = re.fullmatch(r"(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})", str(v).strip())
    if m:
        try:
            return date(int(m[3]), int(m[2]), int(m[1]))
        except ValueError:
            return None
    return None


class ExcelError(Exception):
    pass


def read_rows(data: bytes, columns: dict[str, list[str]]) -> list[tuple[int, dict]]:
    """Đọc trang đầu, dòng 1 là tiêu đề. Trả về (số dòng, {khóa: giá trị}) bỏ qua dòng trống."""
    try:
        wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    except Exception as exc:  # file hỏng hoặc không phải Excel
        raise ExcelError("Không đọc được file. Hãy chọn file Excel (.xlsx).") from exc
    ws = wb.worksheets[0]
    rows = ws.iter_rows(values_only=True)
    header = next(rows, None)
    if not header:
        raise ExcelError("File trống.")
    pos: dict[str, int] = {}
    heads = [norm(h) for h in header]
    for key, names in columns.items():
        for name in names:
            if norm(name) in heads:
                pos[key] = heads.index(norm(name))
                break
    missing = [names[0] for key, names in columns.items() if key not in pos]
    if missing:
        raise ExcelError("Thiếu cột: " + ", ".join(missing) + ". Hãy dùng file mẫu.")
    out = []
    for i, row in enumerate(rows, start=2):
        vals = {k: (row[p] if p < len(row) else None) for k, p in pos.items()}
        vals = {k: (v.strip() if isinstance(v, str) else v) for k, v in vals.items()}
        if all(v in (None, "") for v in vals.values()):
            continue
        out.append((i, vals))
    wb.close()
    return out


def template(headers: list[str], example: list) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.append(headers)
    ws.append(example)
    for i, h in enumerate(headers):
        ws.column_dimensions[chr(65 + i)].width = max(14, len(h) + 4)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
