import os
from contextlib import asynccontextmanager
import uuid
from datetime import date, datetime

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import logic
from app.database import ROOT, get_db
from app.models import Criterion, Deduction, Dept, Employee, Setting

def migrate():
    """Tự cập nhật cấu trúc cơ sở dữ liệu khi ứng dụng khởi động"""
    from alembic import command
    from alembic.config import Config

    cfg = Config(str(ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(ROOT / "backend" / "migrations"))
    command.upgrade(cfg, "head")


@asynccontextmanager
async def lifespan(_: FastAPI):
    migrate()
    yield


app = FastAPI(lifespan=lifespan)
DIST = (ROOT / "frontend" / "dist").resolve()
PHOTO_DIR = (ROOT / os.getenv("PHOTO_DIR", "data/photos")).resolve()
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
MAX_PHOTO = 10 * 1024 * 1024

# Giai đoạn 1 chưa có đăng nhập: mọi thao tác ghi dưới tên này, có quyền quản trị
ACTOR = "Quản trị viên"


def bad(msg: str, code: int = 400):
    raise HTTPException(code, msg)


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/meta")
def meta():
    t = logic.today()
    return {"today": t.isoformat(), "current_month": logic.month_of(t), "months": logic.last_months(12), "actor": ACTOR}


# ================= Phòng ban =================
class DeptIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)


def dept_out(d: Dept, db: Session):
    n = db.scalar(select(func.count()).select_from(Employee).where(Employee.dept_id == d.id, Employee.active))
    return {"id": d.id, "name": d.name, "active_count": n}


@app.get("/api/depts")
def list_depts(db: Session = Depends(get_db)):
    return [dept_out(d, db) for d in db.scalars(select(Dept).order_by(Dept.id))]


def _save_dept(d: Dept, body: DeptIn, db: Session):
    name = body.name.strip()
    if not name:
        bad("Tên phòng ban không được để trống.")
    d.name = name
    try:
        db.add(d)
        db.commit()
    except IntegrityError:
        db.rollback()
        bad("Đã có phòng ban tên này.")
    return dept_out(d, db)


@app.post("/api/depts")
def create_dept(body: DeptIn, db: Session = Depends(get_db)):
    return _save_dept(Dept(), body, db)


@app.put("/api/depts/{dept_id}")
def update_dept(dept_id: int, body: DeptIn, db: Session = Depends(get_db)):
    d = db.get(Dept, dept_id) or bad("Không tìm thấy phòng ban.", 404)
    return _save_dept(d, body, db)


# ================= Nhân sự =================
class EmployeeIn(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    dept_id: int
    title: str = ""
    joined: date | None = None


def emp_out(e: Employee):
    return {"id": e.id, "code": e.code, "name": e.name, "dept_id": e.dept_id, "dept_name": e.dept.name,
            "title": e.title, "joined": e.joined.isoformat() if e.joined else None, "active": e.active}


@app.get("/api/employees")
def list_employees(include_left: bool = False, db: Session = Depends(get_db)):
    q = select(Employee).order_by(Employee.code)
    if not include_left:
        q = q.where(Employee.active)
    return [emp_out(e) for e in db.scalars(q)]


def _save_emp(e: Employee, body: EmployeeIn, db: Session):
    code, name = body.code.strip(), body.name.strip()
    if not code or not name:
        bad("Mã NV và họ tên không được để trống.")
    if not db.get(Dept, body.dept_id):
        bad("Phòng ban không tồn tại.")
    if db.scalar(select(Employee).where(Employee.code == code, Employee.id != (e.id or 0))):
        bad(f"Mã NV {code} đã có.")
    e.code, e.name, e.dept_id, e.title, e.joined = code, name, body.dept_id, body.title.strip(), body.joined
    db.add(e)
    db.commit()
    db.refresh(e)
    return emp_out(e)


@app.post("/api/employees")
def create_employee(body: EmployeeIn, db: Session = Depends(get_db)):
    return _save_emp(Employee(active=True), body, db)


@app.put("/api/employees/{emp_id}")
def update_employee(emp_id: int, body: EmployeeIn, db: Session = Depends(get_db)):
    e = db.get(Employee, emp_id) or bad("Không tìm thấy nhân viên.", 404)
    return _save_emp(e, body, db)


@app.post("/api/employees/{emp_id}/leave")
def employee_leave(emp_id: int, db: Session = Depends(get_db)):
    e = db.get(Employee, emp_id) or bad("Không tìm thấy nhân viên.", 404)
    e.active = False
    db.commit()
    return emp_out(e)


@app.post("/api/employees/{emp_id}/return")
def employee_return(emp_id: int, db: Session = Depends(get_db)):
    e = db.get(Employee, emp_id) or bad("Không tìm thấy nhân viên.", 404)
    e.active = True
    db.commit()
    return emp_out(e)


EMP_COLS = {"code": ["Mã NV", "Ma nhan vien", "Mã nhân viên"], "name": ["Họ tên", "Họ và tên"],
            "dept": ["Phòng ban", "Đơn vị"], "title": ["Chức vụ"], "joined": ["Ngày vào làm"]}


@app.get("/api/employees/template")
def employee_template():
    data = logic.template(["Mã NV", "Họ tên", "Phòng ban", "Chức vụ", "Ngày vào làm"],
                          ["NV001", "Nguyễn Văn An", "Phân xưởng Vận hành", "Trưởng ca", "12/03/2015"])
    return Response(data, media_type=XLSX, headers={"Content-Disposition": 'attachment; filename="mau-nhan-su.xlsx"'})


@app.post("/api/employees/import")
async def import_employees(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        rows = logic.read_rows(await file.read(), EMP_COLS)
    except logic.ExcelError as exc:
        bad(str(exc))
    depts = {logic.norm(d.name): d for d in db.scalars(select(Dept))}
    added = updated = 0
    errors: list[str] = []
    seen: set[str] = set()
    for line, v in rows:
        code = str(v["code"] or "").strip()
        name = str(v["name"] or "").strip()
        if isinstance(v["code"], float) and v["code"].is_integer():
            code = str(int(v["code"]))
        if not code:
            errors.append(f"Dòng {line}: thiếu Mã NV")
            continue
        if not name:
            errors.append(f"Dòng {line}: thiếu họ tên")
            continue
        dept = depts.get(logic.norm(v["dept"]))
        if not dept:
            errors.append(f"Dòng {line}: phòng ban “{v['dept'] or ''}” không có trong danh sách")
            continue
        joined = logic.parse_date(v.get("joined"))
        if v.get("joined") not in (None, "") and not joined:
            errors.append(f"Dòng {line}: ngày vào làm “{v['joined']}” không đúng dạng dd/mm/yyyy")
            continue
        if code in seen:
            errors.append(f"Dòng {line}: Mã NV {code} lặp lại trong file, đã lấy dòng trước")
            continue
        seen.add(code)
        e = db.scalar(select(Employee).where(Employee.code == code))
        if e:
            updated += 1
        else:
            e = Employee(code=code, active=True)
            db.add(e)
            added += 1
        e.name, e.dept_id, e.title, e.joined = name, dept.id, str(v.get("title") or "").strip(), joined
    db.commit()
    return {"added": added, "updated": updated, "errors": errors}


# ================= Tiêu chí =================
class CriterionIn(BaseModel):
    dept_id: int
    code: str = Field(min_length=1, max_length=50)
    content: str = Field(min_length=1)
    group: str = ""
    points: float


def crit_out(c: Criterion):
    return {"id": c.id, "dept_id": c.dept_id, "code": c.code, "content": c.content, "group": c.group,
            "points": c.points, "active": c.active}


@app.get("/api/criteria")
def list_criteria(dept_id: int, db: Session = Depends(get_db)):
    return [crit_out(c) for c in db.scalars(select(Criterion).where(Criterion.dept_id == dept_id).order_by(Criterion.code))]


def _save_crit(c: Criterion, body: CriterionIn, db: Session):
    code, content = body.code.strip(), body.content.strip()
    if not code or not content:
        bad("Mã và nội dung tiêu chí không được để trống.")
    if body.points <= 0:
        bad("Số điểm trừ phải lớn hơn 0.")
    if not db.get(Dept, body.dept_id):
        bad("Phòng ban không tồn tại.")
    if db.scalar(select(Criterion).where(Criterion.dept_id == body.dept_id, Criterion.code == code, Criterion.id != (c.id or 0))):
        bad(f"Phòng này đã có tiêu chí mã {code}.")
    c.dept_id, c.code, c.content, c.group, c.points = body.dept_id, code, content, body.group.strip(), logic.r1(body.points)
    db.add(c)
    db.commit()
    db.refresh(c)
    return crit_out(c)


@app.post("/api/criteria")
def create_criterion(body: CriterionIn, db: Session = Depends(get_db)):
    return _save_crit(Criterion(active=True), body, db)


@app.put("/api/criteria/{crit_id}")
def update_criterion(crit_id: int, body: CriterionIn, db: Session = Depends(get_db)):
    c = db.get(Criterion, crit_id) or bad("Không tìm thấy tiêu chí.", 404)
    return _save_crit(c, body, db)


@app.post("/api/criteria/{crit_id}/active")
def set_criterion_active(crit_id: int, active: bool, db: Session = Depends(get_db)):
    c = db.get(Criterion, crit_id) or bad("Không tìm thấy tiêu chí.", 404)
    c.active = active
    db.commit()
    return crit_out(c)


CRIT_COLS = {"code": ["Mã tiêu chí", "Mã"], "content": ["Nội dung"], "group": ["Nhóm"], "points": ["Số điểm trừ", "Điểm trừ", "Số điểm"]}


@app.get("/api/criteria/template")
def criteria_template():
    data = logic.template(["Mã tiêu chí", "Nội dung", "Nhóm", "Số điểm trừ"],
                          ["VH-01", "Không đeo găng, ủng cách điện khi thao tác thiết bị điện", "Trang bị bảo hộ", 10])
    return Response(data, media_type=XLSX, headers={"Content-Disposition": 'attachment; filename="mau-tieu-chi.xlsx"'})


@app.post("/api/criteria/import")
async def import_criteria(dept_id: int = Form(...), file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not db.get(Dept, dept_id):
        bad("Phòng ban không tồn tại.")
    try:
        rows = logic.read_rows(await file.read(), CRIT_COLS)
    except logic.ExcelError as exc:
        bad(str(exc))
    added = updated = 0
    errors: list[str] = []
    for line, v in rows:
        code = str(v["code"] or "").strip()
        content = str(v["content"] or "").strip()
        pts = logic.parse_number(v["points"])
        if not code:
            errors.append(f"Dòng {line}: thiếu mã tiêu chí")
            continue
        if not content:
            errors.append(f"Dòng {line}: thiếu nội dung")
            continue
        if pts is None or pts <= 0:
            errors.append(f"Dòng {line}: số điểm trừ “{v['points'] if v['points'] is not None else ''}” phải là số lớn hơn 0")
            continue
        c = db.scalar(select(Criterion).where(Criterion.dept_id == dept_id, Criterion.code == code))
        if c:
            updated += 1
        else:
            c = Criterion(dept_id=dept_id, code=code, active=True)
            db.add(c)
            added += 1
        c.content, c.group, c.points = content, str(v.get("group") or "").strip(), logic.r1(pts)
        db.flush()
    db.commit()
    return {"added": added, "updated": updated, "errors": errors}


# ================= Lượt trừ =================
def ded_out(d: Deduction):
    return {"id": d.id, "employee_id": d.employee_id, "employee_code": d.employee.code, "employee_name": d.employee.name,
            "dept_id": d.dept_id, "code": d.code, "content": d.content, "points": d.points, "date": d.date.isoformat(),
            "note": d.note, "photo": bool(d.photo), "by": d.by_name, "status": d.status,
            "cancel_reason": d.cancel_reason, "cancelled_by": d.cancelled_by, "locked": logic.is_locked(logic.month_of(d.date))}


@app.get("/api/deductions")
def list_deductions(month: str, dept_id: int | None = None, employee_id: int | None = None, db: Session = Depends(get_db)):
    if not logic.valid_month(month):
        bad("Tháng không hợp lệ.")
    start, end = logic.month_range(month)
    q = select(Deduction).where(Deduction.date >= start, Deduction.date < end)
    if dept_id:
        q = q.where(Deduction.dept_id == dept_id)
    if employee_id:
        q = q.where(Deduction.employee_id == employee_id)
    return [ded_out(d) for d in db.scalars(q.order_by(Deduction.date.desc(), Deduction.id.desc()))]


@app.post("/api/deductions")
async def create_deduction(
    employee_id: int = Form(...), criterion_id: int = Form(...), date_: date = Form(..., alias="date"),
    note: str = Form(""), confirm_duplicate: bool = Form(False), photo: UploadFile | None = File(None),
    db: Session = Depends(get_db),
):
    e = db.get(Employee, employee_id) or bad("Không tìm thấy nhân viên.", 404)
    if not e.active:
        bad("Nhân viên đã nghỉ việc, không trừ điểm được.")
    c = db.get(Criterion, criterion_id) or bad("Không tìm thấy tiêu chí.", 404)
    if c.dept_id != e.dept_id:
        bad("Tiêu chí không thuộc phòng của nhân viên.")
    if not c.active:
        bad("Tiêu chí đã ngưng dùng.")
    if date_ > logic.today():
        bad("Ngày vi phạm không được sau hôm nay.")
    dup = db.scalar(select(Deduction).where(Deduction.employee_id == e.id, Deduction.criterion_id == c.id,
                                            Deduction.date == date_, Deduction.status == "active"))
    if dup and not confirm_duplicate:
        bad("Nhân viên này đã bị trừ cùng tiêu chí trong cùng ngày.", 409)
    photo_name = None
    if photo is not None and photo.filename:
        data = await photo.read()
        if len(data) > MAX_PHOTO:
            bad("Ảnh quá lớn (tối đa 10 MB).")
        ext = os.path.splitext(photo.filename)[1].lower()
        if ext not in (".jpg", ".jpeg", ".png", ".webp", ".heic"):
            bad("Chỉ nhận ảnh JPG, PNG, WEBP hoặc HEIC.")
        PHOTO_DIR.mkdir(parents=True, exist_ok=True)
        photo_name = uuid.uuid4().hex + ext
        (PHOTO_DIR / photo_name).write_bytes(data)
    d = Deduction(employee_id=e.id, dept_id=e.dept_id, criterion_id=c.id, code=c.code, content=c.content,
                  points=c.points, date=date_, note=note.strip(), photo=photo_name, by_name=ACTOR, status="active")
    db.add(d)
    db.commit()
    db.refresh(d)
    return ded_out(d)


@app.get("/api/deductions/{ded_id}/photo")
def deduction_photo(ded_id: int, db: Session = Depends(get_db)):
    d = db.get(Deduction, ded_id) or bad("Không tìm thấy lượt trừ.", 404)
    if not d.photo or not (PHOTO_DIR / d.photo).is_file():
        bad("Lượt trừ này không có ảnh.", 404)
    return FileResponse(PHOTO_DIR / d.photo)


class CancelIn(BaseModel):
    reason: str


@app.post("/api/deductions/{ded_id}/cancel")
def cancel_deduction(ded_id: int, body: CancelIn, db: Session = Depends(get_db)):
    d = db.get(Deduction, ded_id) or bad("Không tìm thấy lượt trừ.", 404)
    if d.status == "cancelled":
        bad("Lượt trừ này đã hủy.")
    if not body.reason.strip():
        bad("Cần ghi lý do hủy.")
    # Giai đoạn 1: người dùng duy nhất là quản trị viên nên hủy được cả tháng đã khóa
    d.status, d.cancel_reason, d.cancelled_by, d.cancelled_at = "cancelled", body.reason.strip(), ACTOR, datetime.now()
    db.commit()
    return ded_out(d)


# ================= Bảng điểm =================
def _row_out(r: dict):
    return {"employee": emp_out(r["employee"]), "count": r["count"], "lost": r["lost"], "score": r["score"], "grade": r["grade"]}


@app.get("/api/board")
def board(month: str, db: Session = Depends(get_db)):
    """Nhân viên đang làm, cộng người đã nghỉ nhưng có lượt trừ trong tháng"""
    if not logic.valid_month(month):
        bad("Tháng không hợp lệ.")
    start, end = logic.month_range(month)
    had = select(Deduction.employee_id).where(Deduction.date >= start, Deduction.date < end)
    emps = list(db.scalars(select(Employee).where(or_(Employee.active, Employee.id.in_(had))).order_by(Employee.code)))
    return {"month": month, "locked": logic.is_locked(month), "settings": logic.get_settings(db),
            "rows": [_row_out(r) for r in logic.score_rows(db, month, emps)]}


@app.get("/api/employees/{emp_id}/summary")
def employee_summary(emp_id: int, month: str, db: Session = Depends(get_db)):
    e = db.get(Employee, emp_id) or bad("Không tìm thấy nhân viên.", 404)
    if not logic.valid_month(month):
        bad("Tháng không hợp lệ.")
    history = [{"month": m, **{k: v for k, v in logic.score_rows(db, m, [e])[0].items() if k != "employee"}}
               for m in logic.last_months(6)]
    cur = logic.score_rows(db, month, [e])[0]
    return {"employee": emp_out(e), "month": month, "locked": logic.is_locked(month), **_row_out(cur),
            "history": history, "deductions": list_deductions(month, employee_id=e.id, db=db)}


# ================= Cài đặt =================
class SettingsIn(BaseModel):
    start: float
    good: float
    fair: float


@app.get("/api/settings")
def read_settings(db: Session = Depends(get_db)):
    return logic.get_settings(db)


@app.put("/api/settings")
def save_settings(body: SettingsIn, db: Session = Depends(get_db)):
    if body.start <= 0:
        bad("Điểm đầu tháng phải lớn hơn 0.")
    if not (body.fair < body.good <= body.start):
        bad("Cần: ngưỡng Khá < ngưỡng Tốt ≤ điểm đầu tháng.")
    for k, v in body.model_dump().items():
        row = db.get(Setting, k) or Setting(key=k)
        row.value = v
        db.add(row)
    db.commit()
    return logic.get_settings(db)


# Giữ route này ở cuối file: trả file tĩnh, còn lại trả index.html để tải lại trang con không lỗi
@app.get("/{path:path}", include_in_schema=False)
def frontend(path: str):
    if path == "api" or path.startswith("api/"):
        raise HTTPException(404, "Không tìm thấy")
    file = (DIST / path).resolve()
    if file.is_file() and file.is_relative_to(DIST):
        return FileResponse(file)
    if (DIST / "index.html").is_file():
        return FileResponse(DIST / "index.html")
    raise HTTPException(404, "Giao diện chưa được build")
