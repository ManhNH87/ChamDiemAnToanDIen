import os
import uuid
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import catalog, logic
from app.auth import (COOKIE, PERMS, PERM_IDS, User, check_password, current_user, current_user_any, ensure_groups,
                      hash_password, need, new_session, perms_of, weak_reason, write_log)
from app.database import ROOT, get_db
from app.models import Account, Criterion, Deduction, Dept, Employee, Group, Log, LoginSession, Setting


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


def bad(msg: str, code: int = 400):
    raise HTTPException(code, msg)


def fmt(n: float) -> str:
    return f"{n:g}".replace(".", ",")


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/meta")
def meta(user: User = Depends(current_user_any)):
    t = logic.today()
    return {"today": t.isoformat(), "current_month": logic.month_of(t), "months": logic.last_months(12)}


# ================= Khởi tạo, đăng nhập =================
def no_accounts(db: Session) -> bool:
    return db.scalar(select(func.count()).select_from(Account)) == 0


@app.get("/api/setup")
def setup_needed(db: Session = Depends(get_db)):
    return {"needed": no_accounts(db)}


class SetupIn(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    title: str = "Chuyên viên IT"
    dept_name: str = "Phòng Kỹ thuật – An toàn"
    password: str


def _login_response(db: Session, acc: Account, body: dict) -> JSONResponse:
    token = new_session(db, acc)
    db.commit()
    res = JSONResponse(body)
    res.set_cookie(COOKIE, token, httponly=True, samesite="lax", path="/")
    return res


@app.post("/api/setup")
def setup(body: SetupIn, db: Session = Depends(get_db)):
    """F20: tạo quản trị viên đầu tiên, chỉ làm được khi chưa có tài khoản nào"""
    if not no_accounts(db):
        bad("Hệ thống đã có tài khoản quản trị.", 409)
    code, name, dept_name = body.code.strip(), body.name.strip(), body.dept_name.strip() or "Phòng Kỹ thuật – An toàn"
    if not code or not name:
        bad("Cần nhập Mã NV và họ tên.")
    if (why := weak_reason(body.password)):
        bad(why)
    dept = next((d for d in db.scalars(select(Dept)) if logic.norm(d.name) == logic.norm(dept_name)), None)
    if not dept:
        dept = Dept(name=dept_name)
        db.add(dept)
        db.flush()
    emp = db.scalar(select(Employee).where(Employee.code == code))
    if emp:
        emp.active = True
    else:
        emp = Employee(code=code, name=name, dept_id=dept.id, title=body.title.strip(), active=True)
        db.add(emp)
        db.flush()
    groups = ensure_groups(db)
    acc = Account(employee_id=emp.id, group_id=groups["admin"].id, password_hash=hash_password(body.password),
                  must_change=False, last_login=datetime.now())
    db.add(acc)
    db.flush()
    write_log(db, emp.name, "Khởi tạo hệ thống", f"Tạo quản trị viên {code}")
    return _login_response(db, acc, {"ok": True})


class LoginIn(BaseModel):
    code: str
    password: str


@app.post("/api/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    s = logic.get_settings(db)
    acc = db.scalar(select(Account).join(Employee).where(func.lower(Employee.code) == body.code.strip().lower()))
    if not acc:
        bad("Sai mã nhân viên hoặc mật khẩu.", 401)
    now = datetime.now()
    if acc.locked or not acc.employee.active:
        bad("Tài khoản đã bị khóa. Hãy liên hệ quản trị viên.", 423)
    if acc.locked_until and acc.locked_until > now:
        mins = max(1, int((acc.locked_until - now).total_seconds() // 60) + 1)
        bad(f"Tài khoản tạm khóa do nhập sai nhiều lần. Thử lại sau khoảng {mins} phút.", 423)
    if not check_password(body.password, acc.password_hash):
        acc.fail_count += 1
        left = int(s["max_fail"]) - acc.fail_count
        if left <= 0:
            acc.fail_count = 0
            acc.locked_until = now + timedelta(minutes=s["lock_min"])
            write_log(db, "Hệ thống", "Tạm khóa tài khoản", f"{acc.employee.code} nhập sai mật khẩu {int(s['max_fail'])} lần")
            db.commit()
            bad(f"Tài khoản tạm khóa {int(s['lock_min'])} phút do nhập sai {int(s['max_fail'])} lần.", 423)
        db.commit()
        bad(f"Sai mã nhân viên hoặc mật khẩu. Còn {left} lần thử trước khi tài khoản bị tạm khóa.", 401)
    acc.fail_count, acc.locked_until, acc.last_login = 0, None, now
    return _login_response(db, acc, {"ok": True, "must_change": acc.must_change})


@app.post("/api/logout")
def logout(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get(COOKIE)
    if token and (sess := db.get(LoginSession, token)):
        db.delete(sess)
        db.commit()
    res = JSONResponse({"ok": True})
    res.delete_cookie(COOKIE, path="/")
    return res


def me_out(u: User):
    e = u.account.employee
    return {"account_id": u.account.id, "employee_id": e.id, "code": e.code, "name": e.name, "dept_name": e.dept.name,
            "group": u.account.group.name, "perms": sorted(u.perms), "dept_ids": sorted(u.dept_ids),
            "must_change": u.account.must_change}


@app.get("/api/me")
def me(user: User = Depends(current_user_any)):
    return me_out(user)


class PasswordIn(BaseModel):
    old: str = ""
    new: str


@app.post("/api/password")
def change_password(body: PasswordIn, request: Request, user: User = Depends(current_user_any), db: Session = Depends(get_db)):
    acc = db.get(Account, user.account.id)
    # Lần đầu (bắt buộc đổi) vừa đăng nhập xong nên không hỏi lại mật khẩu cũ
    if not acc.must_change and not check_password(body.old, acc.password_hash):
        bad("Mật khẩu hiện tại không đúng.")
    if (why := weak_reason(body.new)):
        bad(why)
    if check_password(body.new, acc.password_hash):
        bad("Mật khẩu mới phải khác mật khẩu cũ.")
    acc.password_hash, acc.must_change = hash_password(body.new), False
    # Đăng xuất các phiên khác của người này
    token = request.cookies.get(COOKIE)
    for s in db.scalars(select(LoginSession).where(LoginSession.account_id == acc.id, LoginSession.token != token)):
        db.delete(s)
    db.commit()
    return {"ok": True}


# ================= Phòng ban =================
class DeptIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)


def dept_out(d: Dept, db: Session):
    n = db.scalar(select(func.count()).select_from(Employee).where(Employee.dept_id == d.id, Employee.active))
    head = db.get(Employee, d.head_id) if d.head_id else None
    return {"id": d.id, "name": d.name, "active_count": n, "head_id": d.head_id,
            "head_code": head.code if head else None, "head_name": head.name if head else None}


@app.get("/api/depts")
def list_depts(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Người quản lý danh mục thấy mọi phòng; người khác chỉ thấy phòng trong phạm vi"""
    rows = list(db.scalars(select(Dept).order_by(Dept.id)))
    if not (user.can("staff") or user.can("criteria") or user.can("users") or user.can("view-all")):
        rows = [d for d in rows if d.id in user.dept_ids]
    return [dept_out(d, db) for d in rows]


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
def create_dept(body: DeptIn, user: User = Depends(need("staff")), db: Session = Depends(get_db)):
    return _save_dept(Dept(), body, db)


@app.put("/api/depts/{dept_id}")
def update_dept(dept_id: int, body: DeptIn, user: User = Depends(need("staff")), db: Session = Depends(get_db)):
    d = db.get(Dept, dept_id) or bad("Không tìm thấy phòng ban.", 404)
    return _save_dept(d, body, db)


class HeadIn(BaseModel):
    head_id: int | None = None


@app.put("/api/depts/{dept_id}/head")
def set_dept_head(dept_id: int, body: HeadIn, user: User = Depends(need("staff")), db: Session = Depends(get_db)):
    """Chọn Trưởng đơn vị (người nhận liên đới), bỏ trống để bỏ chọn"""
    d = db.get(Dept, dept_id) or bad("Không tìm thấy phòng ban.", 404)
    old = db.get(Employee, d.head_id) if d.head_id else None
    e = None
    if body.head_id:
        e = db.get(Employee, body.head_id) or bad("Không tìm thấy nhân viên.", 404)
        if e.dept_id != d.id:
            bad("Trưởng đơn vị phải là nhân viên của phòng này.")
        if not e.active:
            bad("Nhân viên đã nghỉ việc.")
    d.head_id = e.id if e else None
    write_log(db, user.name, "Đổi Trưởng đơn vị",
              f"{d.name}: {old.code + ' – ' + old.name if old else '(chưa chọn)'} → {e.code + ' – ' + e.name if e else '(chưa chọn)'}")
    db.commit()
    return dept_out(d, db)


# ================= Nhân sự =================
class EmployeeIn(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    dept_id: int
    title: str = ""
    joined: date | None = None


def emp_out(e: Employee, has_account: bool | None = None):
    out = {"id": e.id, "code": e.code, "name": e.name, "dept_id": e.dept_id, "dept_name": e.dept.name,
           "title": e.title, "joined": e.joined.isoformat() if e.joined else None, "active": e.active}
    if has_account is not None:
        out["has_account"] = has_account
    return out


@app.get("/api/employees")
def list_employees(include_left: bool = False, user: User = Depends(need("staff", "deduct", "users")), db: Session = Depends(get_db)):
    q = select(Employee).order_by(Employee.code)
    if not include_left:
        q = q.where(Employee.active)
    rows = list(db.scalars(q))
    if not (user.can("staff") or user.can("users")):
        rows = [e for e in rows if user.sees_dept(e.dept_id)]
    with_acc = set(db.scalars(select(Account.employee_id)))
    return [emp_out(e, e.id in with_acc) for e in rows]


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
def create_employee(body: EmployeeIn, user: User = Depends(need("staff")), db: Session = Depends(get_db)):
    return _save_emp(Employee(active=True), body, db)


@app.put("/api/employees/{emp_id}")
def update_employee(emp_id: int, body: EmployeeIn, user: User = Depends(need("staff")), db: Session = Depends(get_db)):
    e = db.get(Employee, emp_id) or bad("Không tìm thấy nhân viên.", 404)
    return _save_emp(e, body, db)


@app.post("/api/employees/{emp_id}/leave")
def employee_leave(emp_id: int, user: User = Depends(need("staff")), db: Session = Depends(get_db)):
    e = db.get(Employee, emp_id) or bad("Không tìm thấy nhân viên.", 404)
    if e.id == user.employee_id:
        bad("Không thể tự đánh dấu mình nghỉ việc.")
    e.active = False
    # Nghỉ việc thì khóa tài khoản và đăng xuất
    acc = db.scalar(select(Account).where(Account.employee_id == e.id))
    if acc:
        acc.locked = True
        for s in db.scalars(select(LoginSession).where(LoginSession.account_id == acc.id)):
            db.delete(s)
    write_log(db, user.name, "Đánh dấu nghỉ việc", f"{e.code} – {e.name}{' (khóa tài khoản)' if acc else ''}")
    db.commit()
    return emp_out(e)


@app.post("/api/employees/{emp_id}/return")
def employee_return(emp_id: int, user: User = Depends(need("staff")), db: Session = Depends(get_db)):
    e = db.get(Employee, emp_id) or bad("Không tìm thấy nhân viên.", 404)
    e.active = True
    write_log(db, user.name, "Đi làm lại", f"{e.code} – {e.name} (tài khoản vẫn khóa đến khi quản trị viên mở)")
    db.commit()
    return emp_out(e)


EMP_COLS = {"code": ["Mã NV", "Ma nhan vien", "Mã nhân viên"], "name": ["Họ tên", "Họ và tên"],
            "dept": ["Phòng ban", "Đơn vị"], "title": ["Chức vụ"], "joined": ["Ngày vào làm"]}


@app.get("/api/employees/template")
def employee_template(user: User = Depends(need("staff"))):
    data = logic.template(["Mã NV", "Họ tên", "Phòng ban", "Chức vụ", "Ngày vào làm"],
                          ["NV001", "Nguyễn Văn An", "Phân xưởng Vận hành", "Trưởng ca", "12/03/2015"])
    return Response(data, media_type=XLSX, headers={"Content-Disposition": 'attachment; filename="mau-nhan-su.xlsx"'})


@app.post("/api/employees/import")
async def import_employees(file: UploadFile = File(...), user: User = Depends(need("staff")), db: Session = Depends(get_db)):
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
    write_log(db, user.name, "Nhập nhân sự", f"Thêm {added}, ghi đè {updated}, bỏ qua {len(errors)} dòng lỗi")
    db.commit()
    return {"added": added, "updated": updated, "errors": errors}


# ================= Tiêu chí =================
class CriterionIn(BaseModel):
    """Tiêu chí riêng của phòng. points = điểm trừ ATĐ, htnv = điểm trừ HTNV"""
    dept_id: int
    code: str = Field(min_length=1, max_length=50)
    content: str = Field(min_length=1)
    group: str = ""
    points: float
    htnv: float = 0


def crit_out(c: Criterion):
    return {"id": c.id, "dept_id": c.dept_id, "common": c.dept_id is None, "code": c.code, "content": c.content,
            "group": c.group, "points": c.points, "atd": c.points, "htnv": c.htnv, "active": c.active,
            "origin_code": c.origin_code, "business": c.business, "scopes": [x for x in c.scopes.split(",") if x],
            "target": c.target, "unit": c.unit, "ld_mode": c.ld_mode, "ld_desc": c.ld_desc, "rule": c.rule,
            "rule_desc": c.rule_desc, "tech_note": c.tech_note,
            "lead_allowed": lead_allowed(c), "unit_only": unit_only(c), "kpi": "CONG_TY" in c.scopes.split(",")}


def unit_only(c: Criterion) -> bool:
    """Tiêu chí chỉ áp dụng cho Đơn vị (B.V.06): chọn phòng, trừ thẳng Trưởng đơn vị"""
    return c.scopes == "DON_VI"


def lead_allowed(c: Criterion) -> bool:
    """Có liên đới Trưởng đơn vị không; mô tả chỉ nói Tập thể ("Ghi nhận điểm thi đua Tập thể…") thì không"""
    return c.ld_mode != "NONE" and not unit_only(c) and not logic.norm(c.ld_desc).startswith("ghinhandiemthidua")


@app.get("/api/criteria")
def list_criteria(dept_id: int, user: User = Depends(need("criteria", "deduct")), db: Session = Depends(get_db)):
    if not user.can("criteria") and not user.sees_dept(dept_id):
        bad("Bạn không phụ trách phòng này.", 403)
    return [crit_out(c) for c in db.scalars(select(Criterion).where(Criterion.dept_id == dept_id).order_by(Criterion.code))]


@app.get("/api/criteria/common")
def list_common_criteria(user: User = Depends(need("criteria", "deduct")), db: Session = Depends(get_db)):
    """Bộ tiêu chí chung Công ty, theo thứ tự đã nhập"""
    return [crit_out(c) for c in db.scalars(select(Criterion).where(Criterion.dept_id.is_(None)).order_by(Criterion.id))]


@app.get("/api/criteria/for-deduct")
def criteria_for_deduct(dept_id: int, user: User = Depends(need("deduct")), db: Session = Depends(get_db)):
    """Tiêu chí dùng được khi trừ điểm nhân viên phòng này: bộ chung và tiêu chí riêng của phòng, đang dùng"""
    if not user.sees_dept(dept_id):
        bad("Bạn không phụ trách phòng này.", 403)
    q = select(Criterion).where(Criterion.active, or_(Criterion.dept_id.is_(None), Criterion.dept_id == dept_id))
    rows = list(db.scalars(q.order_by(Criterion.dept_id.is_(None).desc(), Criterion.id)))
    return [crit_out(c) for c in rows]


@app.get("/api/criteria/common/template")
def common_template(user: User = Depends(need("criteria"))):
    data = logic.template(catalog.TEMPLATE_HEADERS, [
        "A.I.01", "A.I.1", "A - Nội quy, thời gian làm việc, VHDN", "I - Vi phạm nội quy lao động, kỷ luật lao động",
        "CA_NHAN", "Toàn Công ty", "Trang phục khi tham gia hội họp/đào tạo… sai quy định", "Lần/Tháng", 10, 10,
        "NONE", "Không liên đới (Chỉ trừ cá nhân)", "STANDARD", "Không", ""])
    return Response(data, media_type=XLSX, headers={"Content-Disposition": 'attachment; filename="mau-tieu-chi-chung.xlsx"'})


@app.post("/api/criteria/common/import")
async def import_common(file: UploadFile = File(...), user: User = Depends(need("criteria")), db: Session = Depends(get_db)):
    """Nhập bộ tiêu chí chung từ JSON chuẩn hóa hoặc Excel; trùng mã thì ghi đè, dòng lỗi bỏ qua và liệt kê (R13)"""
    try:
        rows = catalog.read(await file.read(), file.filename or "")
    except catalog.CatalogError as exc:
        bad(str(exc))
    added = updated = 0
    errors: list[str] = []
    seen: set[str] = set()
    for line, raw in rows:
        v, err = catalog.check(line, raw)
        if err:
            errors.append(err)
            continue
        c = db.scalar(select(Criterion).where(Criterion.dept_id.is_(None), Criterion.code == v["code"]))
        if c:
            if v["code"] not in seen:
                updated += 1
        else:
            c = Criterion(dept_id=None, code=v["code"], active=True)
            db.add(c)
            added += 1
        seen.add(v["code"])
        for k, val in v.items():
            setattr(c, k, val)
        db.flush()
    total = db.scalar(select(func.count()).select_from(Criterion).where(Criterion.dept_id.is_(None)))
    write_log(db, user.name, "Tải tiêu chí", f"Bộ tiêu chí chung: thêm {added}, ghi đè {updated}, bỏ qua {len(errors)} dòng lỗi")
    db.commit()
    return {"added": added, "updated": updated, "errors": errors, "total": total}


def _save_crit(c: Criterion, body: CriterionIn, db: Session):
    code, content = body.code.strip(), body.content.strip()
    if not code or not content:
        bad("Mã và nội dung tiêu chí không được để trống.")
    if body.points < 0 or body.htnv < 0 or body.points + body.htnv <= 0:
        bad("Điểm trừ không được âm và ít nhất một điểm (ATĐ hoặc HTNV) phải lớn hơn 0.")
    if not db.get(Dept, body.dept_id):
        bad("Phòng ban không tồn tại.")
    if db.scalar(select(Criterion).where(Criterion.dept_id == body.dept_id, Criterion.code == code, Criterion.id != (c.id or 0))):
        bad(f"Phòng này đã có tiêu chí mã {code}.")
    c.dept_id, c.code, c.content, c.group = body.dept_id, code, content, body.group.strip()
    c.points, c.htnv = logic.r1(body.points), logic.r1(body.htnv)
    db.add(c)
    db.commit()
    db.refresh(c)
    return crit_out(c)


@app.post("/api/criteria")
def create_criterion(body: CriterionIn, user: User = Depends(need("criteria")), db: Session = Depends(get_db)):
    return _save_crit(Criterion(active=True), body, db)


@app.put("/api/criteria/{crit_id}")
def update_criterion(crit_id: int, body: CriterionIn, user: User = Depends(need("criteria")), db: Session = Depends(get_db)):
    c = db.get(Criterion, crit_id) or bad("Không tìm thấy tiêu chí.", 404)
    if c.dept_id is None:
        bad("Tiêu chí chung chỉ sửa bằng cách nhập lại file bộ tiêu chí.")
    return _save_crit(c, body, db)


@app.post("/api/criteria/{crit_id}/active")
def set_criterion_active(crit_id: int, active: bool, user: User = Depends(need("criteria")), db: Session = Depends(get_db)):
    c = db.get(Criterion, crit_id) or bad("Không tìm thấy tiêu chí.", 404)
    c.active = active
    db.commit()
    return crit_out(c)


CRIT_COLS = {"code": ["Mã tiêu chí", "Mã"], "content": ["Nội dung"], "group": ["Nhóm"],
             "points": ["Số điểm trừ", "Điểm trừ ATĐ", "Điểm trừ", "Số điểm"], "htnv": ["Điểm trừ HTNV"]}


@app.get("/api/criteria/template")
def criteria_template(user: User = Depends(need("criteria"))):
    data = logic.template(["Mã tiêu chí", "Nội dung", "Nhóm", "Điểm trừ ATĐ", "Điểm trừ HTNV"],
                          ["VH-01", "Không đeo găng, ủng cách điện khi thao tác thiết bị điện", "Trang bị bảo hộ", 10, 0])
    return Response(data, media_type=XLSX, headers={"Content-Disposition": 'attachment; filename="mau-tieu-chi.xlsx"'})


@app.post("/api/criteria/import")
async def import_criteria(dept_id: int = Form(...), file: UploadFile = File(...), user: User = Depends(need("criteria")),
                          db: Session = Depends(get_db)):
    dept = db.get(Dept, dept_id) or bad("Phòng ban không tồn tại.")
    try:
        rows = logic.read_rows(await file.read(), CRIT_COLS, optional=("group", "htnv"))
    except logic.ExcelError as exc:
        bad(str(exc))
    added = updated = 0
    errors: list[str] = []
    for line, v in rows:
        code = str(v["code"] or "").strip()
        content = str(v["content"] or "").strip()
        pts = logic.parse_number(v["points"])
        htnv = logic.parse_number(v["htnv"]) if v["htnv"] not in (None, "") else 0.0
        if not code:
            errors.append(f"Dòng {line}: thiếu mã tiêu chí")
            continue
        if not content:
            errors.append(f"Dòng {line}: thiếu nội dung")
            continue
        if pts is None or pts < 0 or (pts == 0 and not htnv):
            errors.append(f"Dòng {line}: số điểm trừ “{v['points'] if v['points'] is not None else ''}” phải là số lớn hơn 0")
            continue
        if htnv is None or htnv < 0:
            errors.append(f"Dòng {line}: điểm trừ HTNV “{v['htnv']}” phải là số không âm")
            continue
        c = db.scalar(select(Criterion).where(Criterion.dept_id == dept_id, Criterion.code == code))
        if c:
            updated += 1
        else:
            c = Criterion(dept_id=dept_id, code=code, active=True)
            db.add(c)
            added += 1
        c.content, c.group, c.points, c.htnv = content, str(v.get("group") or "").strip(), logic.r1(pts), logic.r1(htnv)
        db.flush()
    write_log(db, user.name, "Tải tiêu chí", f"{dept.name}: thêm {added}, ghi đè {updated}, bỏ qua {len(errors)} dòng lỗi")
    db.commit()
    return {"added": added, "updated": updated, "errors": errors}


# ================= Lượt trừ =================
def can_cancel(d: Deduction, user: User) -> bool:
    if d.status != "active":
        return False
    if user.can("edit-locked"):
        return True
    locked = logic.is_locked(logic.month_of(d.date))
    return not locked and user.can("cancel-own") and d.by_account_id == user.account.id


def can_reply(d: Deduction, user: User) -> bool:
    if d.status != "active" or not d.fb_text or d.reply:
        return False
    if logic.is_locked(logic.month_of(d.date)) and not user.can("edit-locked"):
        return False
    return user.can("reply") and user.sees_dept(d.dept_id)


def can_feedback(d: Deduction, user: User) -> bool:
    return (user.can("self") and d.employee_id == user.employee_id and d.status == "active" and not d.fb_text
            and not logic.is_locked(logic.month_of(d.date)))


KIND_LABEL = {"personal": "Cá nhân", "lead": "Liên đới Trưởng đơn vị", "collective": "Liên đới Tập thể"}


def ded_out(d: Deduction, user: User):
    parent = d.parent if d.parent_id else None
    src = parent.employee if parent else None
    e = d.employee
    return {"id": d.id, "kind": d.kind, "kind_label": KIND_LABEL.get(d.kind, d.kind), "parent_id": d.parent_id,
            "of_code": src.code if src else None, "of_name": src.name if src else None,
            "employee_id": d.employee_id, "employee_code": e.code if e else None,
            "employee_name": e.name if e else f"Tập thể {d.dept.name}",
            "dept_id": d.dept_id, "dept_name": d.dept.name, "code": d.code, "content": d.content, "points": d.points,
            "atd": d.points, "htnv": d.htnv, "kpi": d.kpi, "bb_no": d.bb_no, "bb_text": d.bb_text,
            "cut_months": d.cut_months, "date": d.date.isoformat(),
            "note": d.note, "photo": bool(d.photo), "by": d.by_name, "status": d.status,
            "cancel_reason": d.cancel_reason, "cancelled_by": d.cancelled_by, "locked": logic.is_locked(logic.month_of(d.date)),
            "feedback": None if not d.fb_text else {
                "text": d.fb_text, "at": d.fb_at.isoformat(timespec="minutes") if d.fb_at else None,
                "reply": d.reply, "reply_reason": d.reply_reason, "replied_by": d.replied_by},
            "can_cancel": can_cancel(d, user), "can_reply": can_reply(d, user), "can_feedback": can_feedback(d, user)}


def _deductions(db: Session, month: str, dept_ids: set[int] | None, employee_id: int | None = None):
    start, end = logic.month_range(month)
    q = select(Deduction).where(Deduction.date >= start, Deduction.date < end)
    if dept_ids is not None:
        q = q.where(Deduction.dept_id.in_(dept_ids))
    if employee_id:
        q = q.where(Deduction.employee_id == employee_id)
    return list(db.scalars(q.order_by(Deduction.date.desc(), Deduction.id.desc())))


@app.get("/api/deductions")
def list_deductions(month: str, dept_id: int | None = None, pending: bool = False,
                    user: User = Depends(need("view-all", "view-dept")), db: Session = Depends(get_db)):
    if not logic.valid_month(month):
        bad("Tháng không hợp lệ.")
    depts = user.dept_ids if not user.can("view-all") else None
    if dept_id:
        if not user.sees_dept(dept_id):
            bad("Bạn không phụ trách phòng này.", 403)
        depts = {dept_id}
    rows = _deductions(db, month, depts)
    if pending:
        rows = [d for d in rows if d.status == "active" and d.fb_text and not d.reply]
    return [ded_out(d, user) for d in rows]


def _group_key(code: str) -> str:
    """Nhóm lũy tiến: mã bỏ phần cuối (A.II.03.1 → A.II.03)"""
    return code.rsplit(".", 1)[0]


def _step(c: Criterion) -> int:
    return int(c.rule[-1]) if c.rule.startswith("PROGRESSIVE_STEP_") else 0


def progressive_hint(db: Session, c: Criterion, employee_id: int | None, day: date) -> dict | None:
    """R9: người này đã có lượt lần N (cùng nhóm lỗi, còn hiệu lực, trong tháng) mà lại chọn lần ≤ N
    thì gợi ý lần N+1; bộ tiêu chí không có lần N+1 thì gợi ý lần cao nhất"""
    if not employee_id or not _step(c):
        return None
    start, end = logic.month_range(logic.month_of(day))
    q = select(Deduction).where(Deduction.employee_id == employee_id, Deduction.kind == "personal",
                                Deduction.status == "active", Deduction.date >= start, Deduction.date < end)
    steps = [x for x in db.scalars(select(Criterion).where(
        Criterion.active, Criterion.dept_id.is_(None) if c.dept_id is None else Criterion.dept_id == c.dept_id))
        if _step(x) and _group_key(x.code) == _group_key(c.code)]
    codes = {x.code: _step(x) for x in steps}
    done = [codes[d.code] for d in db.scalars(q) if d.code in codes]
    if not done or _step(c) > max(done):
        return None
    top = max(done)
    nxt = next((x for x in steps if _step(x) == top + 1), None) or next((x for x in steps if _step(x) == top), None)
    if not nxt or nxt.id == c.id:
        return None
    msg = (f"Tái phạm trong tháng (đã có lần {top}), chuyển sang lần {_step(nxt)}: {nxt.code}." if _step(nxt) > top
           else f"Tái phạm trong tháng, đã ở lần cao nhất: {nxt.code}.")
    return {"criterion": crit_out(nxt), "message": msg}


@app.get("/api/deductions/preview")
def deduction_preview(criterion_id: int, date_: date = Query(..., alias="date"), employee_id: int | None = None,
                      dept_id: int | None = None, user: User = Depends(need("deduct")), db: Session = Depends(get_db)):
    """Thông tin cho hộp thoại Trừ điểm: gợi ý lũy tiến, Trưởng đơn vị và Tập thể sẽ bị trừ bao nhiêu"""
    c = db.get(Criterion, criterion_id) or bad("Không tìm thấy tiêu chí.", 404)
    e = db.get(Employee, employee_id) if employee_id else None
    dept = db.get(Dept, e.dept_id if e else dept_id or 0) or bad("Chọn nhân viên hoặc phòng.")
    if not user.sees_dept(dept.id):
        bad("Bạn không phụ trách phòng này.", 403)
    head = db.get(Employee, dept.head_id) if dept.head_id else None
    warnings = []
    if (lead_allowed(c) or unit_only(c)) and not head:
        warnings.append(f"{dept.name} chưa có Trưởng đơn vị" + ("." if unit_only(c) else ": chỉ trừ cá nhân và Tập thể."))
    if lead_allowed(c) and head and e and head.id == e.id:
        warnings.append("Người vi phạm là Trưởng đơn vị: không trừ liên đới Trưởng đơn vị thêm lần nữa.")
    return {"criterion": crit_out(c), "dept_id": dept.id, "dept_name": dept.name,
            "head": {"id": head.id, "code": head.code, "name": head.name} if head else None,
            "rate": logic.get_settings(db)["lien_doi"], "progressive": progressive_hint(db, c, e.id if e else None, date_),
            "warnings": warnings}


@app.post("/api/deductions")
async def create_deduction(
    criterion_id: int = Form(...), date_: date = Form(..., alias="date"), employee_id: int | None = Form(None),
    dept_id: int | None = Form(None), note: str = Form(""), confirm_duplicate: bool = Form(False),
    lead: bool = Form(False), collective: bool = Form(False), custom_points: float | None = Form(None),
    bb_no: str = Form(""), bb_text: str = Form(""), cut_months: int | None = Form(None),
    photo: UploadFile | None = File(None), user: User = Depends(need("deduct")), db: Session = Depends(get_db),
):
    c = db.get(Criterion, criterion_id) or bad("Không tìm thấy tiêu chí.", 404)
    if not c.active:
        bad("Tiêu chí đã ngưng dùng.")
    if unit_only(c):
        # B.V.06: chọn phòng, trừ thẳng Trưởng đơn vị 100% điểm của lỗi
        dept = db.get(Dept, dept_id or 0) or bad("Tiêu chí này áp dụng cho Đơn vị: hãy chọn phòng.")
        if not user.sees_dept(dept.id):
            bad("Bạn chỉ trừ điểm được phòng mình phụ trách.", 403)
        if not dept.head_id:
            bad(f"{dept.name} chưa có Trưởng đơn vị, chưa trừ được. Chọn Trưởng đơn vị ở Danh mục → Phòng ban.")
        e = db.get(Employee, dept.head_id)
    else:
        e = db.get(Employee, employee_id or 0) or bad("Không tìm thấy nhân viên.", 404)
        if not user.sees_dept(e.dept_id):
            bad("Bạn chỉ trừ điểm được nhân viên thuộc phòng mình phụ trách.", 403)
        dept = db.get(Dept, e.dept_id)
    if not e.active:
        bad("Nhân viên đã nghỉ việc, không trừ điểm được.")
    if c.dept_id is not None and c.dept_id != e.dept_id:
        bad("Tiêu chí không thuộc phòng của nhân viên.")
    if date_ > logic.today():
        bad("Ngày vi phạm không được sau hôm nay.")
    if logic.is_locked(logic.month_of(date_)) and not user.can("edit-locked"):
        bad(f"Tháng {logic.month_of(date_)} đã khóa, không trừ điểm vào tháng này được.")
    atd, htnv = c.points, c.htnv
    if c.rule == "CUSTOM_SCORE_10_100":  # R10
        if custom_points is None or not 10 <= custom_points <= 100:
            bad("Điểm từ 10 đến 100.")
        if not bb_no.strip() or not bb_text.strip():
            bad("Phải ghi số biên bản và nội dung biên bản của Hội đồng.")
        atd = htnv = logic.r1(custom_points)
    months = None
    if c.rule == "SUSPEND_HTNV_3_6_MONTHS":  # R11
        if cut_months is None or not 3 <= cut_months <= 6:
            bad("Số tháng cắt HTNV phải từ 3 đến 6.")
        months = cut_months
    dup = db.scalar(select(Deduction).where(Deduction.employee_id == e.id, Deduction.criterion_id == c.id,
                                            Deduction.kind == "personal", Deduction.date == date_, Deduction.status == "active"))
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
    base = dict(dept_id=dept.id, criterion_id=c.id, code=c.code, content=c.content, date=date_, by_name=user.name,
                by_account_id=user.account.id, status="active")
    d = Deduction(kind="personal", employee_id=e.id, points=atd, htnv=htnv, note=note.strip(), photo=photo_name,
                  bb_no=bb_no.strip() or None, bb_text=bb_text.strip() or None, cut_months=months,
                  kpi="CONG_TY" in c.scopes.split(","), **base)
    db.add(d)
    db.flush()
    # Liên đới (F24): Bắt buộc thì tự trừ; Gợi ý thì theo ô người trừ đánh dấu
    warnings, extra = [], []
    if c.ld_mode != "NONE" and not unit_only(c):
        rate = logic.get_settings(db)["lien_doi"] / 100
        want_lead = lead_allowed(c) and (c.ld_mode == "MANDATORY" or lead)
        want_col = c.ld_mode == "MANDATORY" or collective
        part = dict(points=logic.r1(atd * rate), htnv=logic.r1(htnv * rate), parent_id=d.id, **base)
        if want_lead:
            if not dept.head_id:
                warnings.append(f"{dept.name} chưa có Trưởng đơn vị: chỉ trừ cá nhân và Tập thể.")  # R12
            elif dept.head_id != e.id:
                db.add(Deduction(kind="lead", employee_id=dept.head_id, **part))
                extra.append("Trưởng đơn vị")
        if want_col:
            db.add(Deduction(kind="collective", employee_id=None, **part))
            extra.append("Tập thể")
    detail = f"{e.code} – {e.name} – {c.code} – ATĐ {fmt(atd)}, HTNV {fmt(htnv)} – ngày {date_:%d/%m/%Y}"
    if months:
        detail += f" – cắt HTNV {months} tháng"
    if extra:
        detail += " – liên đới " + ", ".join(extra)
    write_log(db, user.name, "Trừ điểm", detail)
    db.commit()
    db.refresh(d)
    return {**ded_out(d, user), "warnings": warnings}


def _visible_deduction(db: Session, ded_id: int, user: User) -> Deduction:
    d = db.get(Deduction, ded_id) or bad("Không tìm thấy lượt trừ.", 404)
    if not (user.sees_dept(d.dept_id) or (user.can("self") and d.employee_id == user.employee_id)):
        bad("Không tìm thấy lượt trừ.", 404)
    return d


@app.get("/api/deductions/{ded_id}/photo")
def deduction_photo(ded_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    d = _visible_deduction(db, ded_id, user)
    if not d.photo or not (PHOTO_DIR / d.photo).is_file():
        bad("Lượt trừ này không có ảnh.", 404)
    return FileResponse(PHOTO_DIR / d.photo)


class CancelIn(BaseModel):
    reason: str


def _cancel(d: Deduction, reason: str, user: User, db: Session):
    """Hủy lượt trừ; lượt cá nhân thì các lượt liên đới đi kèm cũng hủy theo"""
    now = datetime.now()
    rows = [d] + list(db.scalars(select(Deduction).where(Deduction.parent_id == d.id, Deduction.status == "active")))
    for x in rows:
        x.status, x.cancel_reason, x.cancelled_by, x.cancelled_at = "cancelled", reason, user.name, now


@app.post("/api/deductions/{ded_id}/cancel")
def cancel_deduction(ded_id: int, body: CancelIn, user: User = Depends(need("cancel-own", "edit-locked")), db: Session = Depends(get_db)):
    d = _visible_deduction(db, ded_id, user)
    if d.status == "cancelled":
        bad("Lượt trừ này đã hủy.")
    if not body.reason.strip():
        bad("Cần ghi lý do hủy.")
    if not can_cancel(d, user):
        if logic.is_locked(logic.month_of(d.date)):
            bad("Tháng đã khóa. Chỉ quản trị viên hủy được.", 403)
        bad("Bạn chỉ hủy được lượt trừ do chính mình ghi.", 403)
    _cancel(d, body.reason.strip(), user, db)
    write_log(db, user.name, "Hủy lượt trừ", f"{_who(d)} – {d.code} – ATĐ {fmt(d.points)}, HTNV {fmt(d.htnv)} – ngày {d.date:%d/%m/%Y}: {body.reason.strip()}")
    db.commit()
    return ded_out(d, user)


def _who(d: Deduction) -> str:
    return d.employee.code if d.employee else f"Tập thể {d.dept.name}"


class FeedbackIn(BaseModel):
    text: str


@app.post("/api/deductions/{ded_id}/feedback")
def send_feedback(ded_id: int, body: FeedbackIn, user: User = Depends(need("self")), db: Session = Depends(get_db)):
    d = db.get(Deduction, ded_id)
    if not d or d.employee_id != user.employee_id:
        bad("Không tìm thấy lượt trừ.", 404)
    if not body.text.strip():
        bad("Cần ghi nội dung phản hồi.")
    if d.fb_text:
        bad("Lượt trừ này đã được phản hồi, mỗi lượt chỉ gửi một lần.")
    if d.status != "active":
        bad("Lượt trừ này đã hủy.")
    if logic.is_locked(logic.month_of(d.date)):
        bad("Tháng đã khóa, không gửi phản hồi được nữa.")
    d.fb_text, d.fb_at = body.text.strip(), datetime.now()
    write_log(db, user.name, "Gửi phản hồi", f"{d.code} – ngày {d.date:%d/%m/%Y}")
    db.commit()
    return ded_out(d, user)


class ReplyIn(BaseModel):
    choice: str  # keep | cancel
    reason: str


@app.post("/api/deductions/{ded_id}/reply")
def reply_feedback(ded_id: int, body: ReplyIn, user: User = Depends(need("reply")), db: Session = Depends(get_db)):
    d = _visible_deduction(db, ded_id, user)
    if body.choice not in ("keep", "cancel"):
        bad("Chọn Giữ nguyên hoặc Hủy lượt trừ.")
    if not body.reason.strip():
        bad("Cần ghi lý do.")
    if not d.fb_text:
        bad("Lượt trừ này chưa có phản hồi.")
    if d.reply:
        bad("Phản hồi này đã được trả lời.")
    if not can_reply(d, user):
        if logic.is_locked(logic.month_of(d.date)):
            bad("Tháng đã khóa. Chỉ quản trị viên xử lý được.", 403)
        bad("Bạn không phụ trách phòng này.", 403)
    d.reply, d.reply_reason, d.replied_by, d.replied_at = body.choice, body.reason.strip(), user.name, datetime.now()
    if body.choice == "cancel":
        _cancel(d, body.reason.strip(), user, db)
    write_log(db, user.name, "Trả lời phản hồi", f"{_who(d)} – {d.code}: {'Giữ nguyên' if body.choice == 'keep' else 'Hủy lượt trừ'} – {body.reason.strip()}")
    db.commit()
    return ded_out(d, user)


# ================= Bảng điểm =================
SCORE_KEYS = ("count", "lost", "score", "grade", "atd", "lost_atd", "grade_atd", "htnv", "lost_htnv", "grade_htnv", "cut")


def _row_out(r: dict):
    return {"employee": emp_out(r["employee"]), **{k: r[k] for k in SCORE_KEYS}}


@app.get("/api/board")
def board(month: str, user: User = Depends(need("view-all", "view-dept")), db: Session = Depends(get_db)):
    """Nhân viên đang làm, cộng người đã nghỉ nhưng có lượt trừ trong tháng; chỉ trong phạm vi phòng"""
    if not logic.valid_month(month):
        bad("Tháng không hợp lệ.")
    start, end = logic.month_range(month)
    had = select(Deduction.employee_id).where(Deduction.date >= start, Deduction.date < end, Deduction.employee_id.is_not(None))
    q = select(Employee).where(or_(Employee.active, Employee.id.in_(had))).order_by(Employee.code)
    if not user.can("view-all"):
        q = q.where(Employee.dept_id.in_(user.dept_ids))
    emps = list(db.scalars(q))
    depts = [d for d in db.scalars(select(Dept).order_by(Dept.id)) if user.sees_dept(d.id)]
    return {"month": month, "locked": logic.is_locked(month), "settings": logic.get_settings(db),
            "rows": [_row_out(r) for r in logic.score_rows(db, month, emps)],
            "collective": logic.collective_rows(db, month, depts)}


def _summary(db: Session, e: Employee, month: str, user: User):
    if not logic.valid_month(month):
        bad("Tháng không hợp lệ.")
    history = [{"month": m, **{k: v for k, v in logic.score_rows(db, m, [e])[0].items() if k != "employee"}}
               for m in logic.last_months(6)]
    cur = logic.score_rows(db, month, [e])[0]
    return {"employee": emp_out(e), "month": month, "locked": logic.is_locked(month), **_row_out(cur),
            "history": history, "deductions": [ded_out(d, user) for d in _deductions(db, month, None, e.id)]}


@app.get("/api/employees/{emp_id}/summary")
def employee_summary(emp_id: int, month: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    e = db.get(Employee, emp_id) or bad("Không tìm thấy nhân viên.", 404)
    is_me = e.id == user.employee_id and user.can("self")
    if not is_me and not ((user.can("view-all") or user.can("view-dept")) and user.sees_dept(e.dept_id)):
        bad("Bạn không có quyền xem nhân viên này.", 403)
    return _summary(db, e, month, user)


@app.get("/api/me/summary")
def my_summary(month: str, user: User = Depends(need("self")), db: Session = Depends(get_db)):
    return _summary(db, user.account.employee, month, user)


# ================= Cài đặt =================
class SettingsIn(BaseModel):
    start: float
    good: float
    fair: float
    lien_doi: float = 50
    max_fail: float = 5
    lock_min: float = 15
    idle_min: float = 30


@app.get("/api/settings")
def read_settings(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return logic.get_settings(db)


@app.put("/api/settings")
def save_settings(body: SettingsIn, user: User = Depends(need("users")), db: Session = Depends(get_db)):
    if body.start <= 0:
        bad("Điểm đầu tháng phải lớn hơn 0.")
    if not (body.fair < body.good <= body.start):
        bad("Cần: ngưỡng Khá < ngưỡng Tốt ≤ điểm đầu tháng.")
    if not 0 <= body.lien_doi <= 100:
        bad("Tỷ lệ liên đới phải từ 0 đến 100%.")
    if body.max_fail < 1 or body.lock_min < 1 or body.idle_min < 1:
        bad("Số lần sai, thời gian khóa và thời gian tự đăng xuất phải từ 1 trở lên.")
    old = logic.get_settings(db)
    new = body.model_dump()
    for k in ("max_fail", "lock_min", "idle_min"):
        new[k] = float(int(new[k]))
    for k, v in new.items():
        row = db.get(Setting, k) or Setting(key=k)
        row.value = v
        db.add(row)
    changed = [f"{k}: {fmt(old[k])} → {fmt(v)}" for k, v in new.items() if old.get(k) != v]
    if changed:
        write_log(db, user.name, "Đổi cài đặt", "; ".join(changed))
    db.commit()
    return logic.get_settings(db)


# ================= Người dùng, nhóm quyền, nhật ký =================
def acc_out(a: Account):
    now = datetime.now()
    state = ("locked" if a.locked else "temp-locked" if a.locked_until and a.locked_until > now
             else "must-change" if a.must_change else "ok")
    return {"id": a.id, "employee_id": a.employee_id, "code": a.employee.code, "name": a.employee.name,
            "dept_name": a.employee.dept.name, "group_id": a.group_id, "group_name": a.group.name,
            "dept_ids": [d.id for d in a.depts], "dept_names": [d.name for d in a.depts],
            "last_login": a.last_login.isoformat(timespec="minutes") if a.last_login else None, "state": state}


@app.get("/api/accounts")
def list_accounts(user: User = Depends(need("users")), db: Session = Depends(get_db)):
    return [acc_out(a) for a in db.scalars(select(Account).join(Employee).order_by(Employee.code))]


class AccountIn(BaseModel):
    employee_id: int
    group_id: int
    dept_ids: list[int] = []
    password: str


class AccountEdit(BaseModel):
    group_id: int
    dept_ids: list[int] = []


def _set_access(db: Session, a: Account, group_id: int, dept_ids: list[int]) -> Group:
    g = db.get(Group, group_id) or bad("Nhóm quyền không tồn tại.")
    depts = [db.get(Dept, i) for i in dept_ids]
    if any(d is None for d in depts):
        bad("Phòng phụ trách không tồn tại.")
    a.group, a.depts = g, depts
    return g


@app.post("/api/accounts")
def create_account(body: AccountIn, user: User = Depends(need("users")), db: Session = Depends(get_db)):
    e = db.get(Employee, body.employee_id) or bad("Không tìm thấy nhân viên.")
    if not e.active:
        bad("Nhân viên đã nghỉ việc.")
    if db.scalar(select(Account).where(Account.employee_id == e.id)):
        bad(f"{e.code} đã có tài khoản.")
    if (why := weak_reason(body.password)):
        bad(why)
    a = Account(employee_id=e.id, password_hash=hash_password(body.password), must_change=True)
    g = _set_access(db, a, body.group_id, body.dept_ids)
    db.add(a)
    write_log(db, user.name, "Tạo tài khoản", f"{e.code} – {e.name} – nhóm {g.name}")
    db.commit()
    db.refresh(a)
    return acc_out(a)


@app.put("/api/accounts/{acc_id}")
def update_account(acc_id: int, body: AccountEdit, user: User = Depends(need("users")), db: Session = Depends(get_db)):
    a = db.get(Account, acc_id) or bad("Không tìm thấy tài khoản.", 404)
    old_group = a.group.name
    if a.id == user.account.id and body.group_id != a.group_id:
        bad("Không thể tự đổi nhóm quyền của chính mình.")
    g = _set_access(db, a, body.group_id, body.dept_ids)
    write_log(db, user.name, "Đổi quyền",
              f"Tài khoản {a.employee.code}: nhóm {old_group} → {g.name}; phụ trách: {', '.join(d.name for d in a.depts) or 'không'}")
    db.commit()
    return acc_out(a)


class ResetIn(BaseModel):
    password: str


@app.post("/api/accounts/{acc_id}/reset")
def reset_password(acc_id: int, body: ResetIn, user: User = Depends(need("users")), db: Session = Depends(get_db)):
    a = db.get(Account, acc_id) or bad("Không tìm thấy tài khoản.", 404)
    if (why := weak_reason(body.password)):
        bad(why)
    a.password_hash, a.must_change, a.fail_count, a.locked_until = hash_password(body.password), True, 0, None
    for s in db.scalars(select(LoginSession).where(LoginSession.account_id == a.id)):
        db.delete(s)
    write_log(db, user.name, "Đặt lại mật khẩu", f"Tài khoản {a.employee.code} – {a.employee.name}")
    db.commit()
    return acc_out(a)


@app.post("/api/accounts/{acc_id}/lock")
def lock_account(acc_id: int, locked: bool, user: User = Depends(need("users")), db: Session = Depends(get_db)):
    a = db.get(Account, acc_id) or bad("Không tìm thấy tài khoản.", 404)
    if a.id == user.account.id:
        bad("Không thể tự khóa tài khoản của chính mình.")
    if not locked and not a.employee.active:
        bad("Nhân viên đã nghỉ việc. Hãy cho đi làm lại trong Danh mục trước khi mở khóa.")
    a.locked = locked
    if not locked:
        a.fail_count, a.locked_until = 0, None
    else:
        for s in db.scalars(select(LoginSession).where(LoginSession.account_id == a.id)):
            db.delete(s)
    write_log(db, user.name, "Khóa tài khoản" if locked else "Mở khóa tài khoản", f"{a.employee.code} – {a.employee.name}")
    db.commit()
    return acc_out(a)


class BulkIn(BaseModel):
    password: str


@app.post("/api/accounts/bulk")
def bulk_accounts(body: BulkIn, user: User = Depends(need("users")), db: Session = Depends(get_db)):
    """F21: tạo tài khoản nhóm Nhân viên cho mọi nhân viên đang làm chưa có tài khoản"""
    if (why := weak_reason(body.password)):
        bad(why)
    staff = ensure_groups(db)["staff"]
    have = set(db.scalars(select(Account.employee_id)))
    pw = hash_password(body.password)  # cùng mật khẩu ban đầu
    n = 0
    for e in db.scalars(select(Employee).where(Employee.active)):
        if e.id not in have:
            db.add(Account(employee_id=e.id, group_id=staff.id, password_hash=pw, must_change=True))
            n += 1
    write_log(db, user.name, "Tạo tài khoản hàng loạt", f"Tạo {n} tài khoản nhóm {staff.name}")
    db.commit()
    return {"created": n}


@app.get("/api/perms")
def list_perms(user: User = Depends(need("users"))):
    return [{"id": p, "label": label} for p, label in PERMS]


def group_out(g: Group, db: Session):
    n = db.scalar(select(func.count()).select_from(Account).where(Account.group_id == g.id))
    return {"id": g.id, "name": g.name, "key": g.key, "perms": sorted(perms_of(g)), "members": n}


@app.get("/api/groups")
def list_groups(user: User = Depends(need("users")), db: Session = Depends(get_db)):
    ensure_groups(db)
    db.commit()
    return [group_out(g, db) for g in db.scalars(select(Group).order_by(Group.id))]


class GroupIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    perms: list[str] = []


@app.post("/api/groups")
def create_group(body: GroupIn, user: User = Depends(need("users")), db: Session = Depends(get_db)):
    name = body.name.strip()
    if not name:
        bad("Cần nhập tên nhóm.")
    if db.scalar(select(Group).where(Group.name == name)):
        bad("Đã có nhóm tên này.")
    g = Group(name=name, perms=",".join(p for p in body.perms if p in PERM_IDS))
    db.add(g)
    write_log(db, user.name, "Đổi quyền", f"Tạo nhóm {name}")
    db.commit()
    return group_out(g, db)


@app.put("/api/groups/{group_id}")
def update_group(group_id: int, body: GroupIn, user: User = Depends(need("users")), db: Session = Depends(get_db)):
    g = db.get(Group, group_id) or bad("Không tìm thấy nhóm.", 404)
    if g.key == "admin" and set(body.perms) != set(PERM_IDS):
        bad("Nhóm Quản trị viên luôn có đủ mọi quyền.")
    name = body.name.strip() or g.name
    if db.scalar(select(Group).where(Group.name == name, Group.id != g.id)):
        bad("Đã có nhóm tên này.")
    labels = dict(PERMS)
    old, new = perms_of(g), {p for p in body.perms if p in PERM_IDS}
    changes = [f"thêm {labels[p]}" for p in sorted(new - old)] + [f"bỏ {labels[p]}" for p in sorted(old - new)]
    if name != g.name:
        changes.insert(0, f"đổi tên {g.name} → {name}")
    g.name, g.perms = name, ",".join(sorted(new))
    if changes:
        write_log(db, user.name, "Đổi quyền", f"Nhóm {name}: " + "; ".join(changes))
    db.commit()
    return group_out(g, db)


@app.get("/api/logs")
def list_logs(action: str | None = None, limit: int = 500, user: User = Depends(need("log")), db: Session = Depends(get_db)):
    q = select(Log).order_by(Log.id.desc()).limit(min(max(limit, 1), 2000))
    if action:
        q = q.where(Log.action == action)
    actions = sorted(set(db.scalars(select(Log.action).distinct())))
    return {"actions": actions, "rows": [{"at": r.at.isoformat(timespec="minutes"), "who": r.who, "action": r.action, "detail": r.detail}
                                         for r in db.scalars(q)]}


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
