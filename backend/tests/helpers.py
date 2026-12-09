import io

from openpyxl import Workbook


def xlsx(rows: list[list]) -> bytes:
    wb = Workbook()
    ws = wb.active
    for r in rows:
        ws.append(r)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def upload(data: bytes, name: str = "file.xlsx"):
    return {"file": (name, data, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}


def make_dept(client, name="Phân xưởng Vận hành") -> int:
    r = client.post("/api/depts", json={"name": name})
    assert r.status_code == 200, r.text
    return r.json()["id"]


def make_emp(client, dept_id, code="NV001", name="Nguyễn Văn An") -> int:
    r = client.post("/api/employees", json={"code": code, "name": name, "dept_id": dept_id, "title": "Trưởng ca"})
    assert r.status_code == 200, r.text
    return r.json()["id"]


def make_crit(client, dept_id, code="VH-01", points=10, content="Không đeo găng cách điện") -> int:
    r = client.post("/api/criteria", json={"dept_id": dept_id, "code": code, "content": content, "group": "Bảo hộ", "points": points})
    assert r.status_code == 200, r.text
    return r.json()["id"]


def new_client():
    from fastapi.testclient import TestClient

    from app.main import app
    return TestClient(app)


def login(code, pw="Abc12345"):
    c = new_client()
    r = c.post("/api/login", json={"code": code, "password": pw})
    assert r.status_code == 200, r.text
    return c


def make_account(client, emp_id, group="manager", dept_ids=(), pw="Abc12345", change=True) -> int:
    """Tạo tài khoản, trả về id. change=True thì đăng nhập đổi mật khẩu luôn để dùng được ngay"""
    groups = {g["key"]: g["id"] for g in client.get("/api/groups").json()}
    r = client.post("/api/accounts", json={"employee_id": emp_id, "group_id": groups[group], "dept_ids": list(dept_ids), "password": pw})
    assert r.status_code == 200, r.text
    return r.json()["id"]


def user_client(client, emp_id, code, group="manager", dept_ids=()):
    """Tạo tài khoản và trả về phiên đăng nhập đã đổi mật khẩu (mật khẩu mới Xyz12345)"""
    make_account(client, emp_id, group, dept_ids)
    c = login(code)
    r = c.post("/api/password", json={"new": "Xyz12345"})
    assert r.status_code == 200, r.text
    return c


def board_rows(client, month):
    """Các dòng bảng điểm, bỏ nhân viên quản trị AD01 tạo lúc khởi tạo"""
    return [r for r in client.get(f"/api/board?month={month}").json()["rows"] if r["employee"]["code"] != "AD01"]


def emps(client, qs=""):
    return [e for e in client.get(f"/api/employees{qs}").json() if e["code"] != "AD01"]
