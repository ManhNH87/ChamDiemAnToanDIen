"""F8, F14, F20: khởi tạo, đăng nhập, đổi mật khẩu, khóa khi sai, tự đăng xuất"""
from datetime import datetime, timedelta

from sqlalchemy import update

from app.database import SessionLocal
from app.models import Account, LoginSession
from tests.helpers import make_account, make_dept, make_emp, new_client


def test_c20_setup_once_then_login(anon):
    assert anon.get("/api/setup").json() == {"needed": True}
    assert anon.get("/api/me").status_code == 401
    r = anon.post("/api/setup", json={"code": "IT01", "name": "Nguyễn IT", "password": "abc"})
    assert r.status_code == 400 and "8 ký tự" in r.json()["detail"]
    r = anon.post("/api/setup", json={"code": "IT01", "name": "Nguyễn IT", "password": "Abc12345"})
    assert r.status_code == 200
    me = anon.get("/api/me").json()
    assert me["group"] == "Quản trị viên" and me["dept_name"] == "Phòng Kỹ thuật – An toàn" and not me["must_change"]
    emp = [e for e in anon.get("/api/employees").json() if e["code"] == "IT01"][0]
    assert emp["title"] == "Chuyên viên IT" and emp["has_account"]
    # Lần sau không còn màn hình khởi tạo
    assert anon.get("/api/setup").json() == {"needed": False}
    other = new_client()
    assert other.post("/api/setup", json={"code": "X1", "name": "Kẻ lạ", "password": "Abc12345"}).status_code == 409
    # Đăng xuất rồi đăng nhập lại bằng Mã NV (không phân biệt hoa thường)
    anon.post("/api/logout")
    assert anon.get("/api/me").status_code == 401
    assert anon.post("/api/login", json={"code": "it01", "password": "Abc12345"}).status_code == 200


def test_c9_first_login_must_change_password(client):
    d = make_dept(client)
    e = make_emp(client, d, "NV010", "Lê Văn Mới")
    make_account(client, e, "staff", pw="Tam12345")
    c = new_client()
    r = c.post("/api/login", json={"code": "NV010", "password": "Tam12345"})
    assert r.json()["must_change"] is True
    assert c.get("/api/me").json()["must_change"] is True
    blocked = c.get("/api/me/summary?month=01/2026")
    assert blocked.status_code == 403 and "đổi mật khẩu" in blocked.json()["detail"]
    assert c.post("/api/password", json={"new": "ngan1"}).status_code == 400
    assert c.post("/api/password", json={"new": "Tam12345"}).status_code == 400  # trùng mật khẩu cũ
    assert c.post("/api/password", json={"new": "Moi12345"}).status_code == 200
    assert c.get("/api/me").json()["must_change"] is False
    # Đổi lần sau thì phải nhập đúng mật khẩu cũ
    assert c.post("/api/password", json={"old": "sai", "new": "Moi99999"}).status_code == 400
    assert c.post("/api/password", json={"old": "Moi12345", "new": "Moi99999"}).status_code == 200
    assert new_client().post("/api/login", json={"code": "NV010", "password": "Moi99999"}).status_code == 200


def test_c10_lock_after_5_wrong_passwords(client):
    c = new_client()
    for i in range(4):
        r = c.post("/api/login", json={"code": "AD01", "password": "sai"})
        assert r.status_code == 401 and f"Còn {4 - i} lần" in r.json()["detail"]
    r = c.post("/api/login", json={"code": "AD01", "password": "sai"})
    assert r.status_code == 423 and "15 phút" in r.json()["detail"]
    # Đúng mật khẩu vẫn bị chặn khi đang tạm khóa
    r = c.post("/api/login", json={"code": "AD01", "password": "Abc12345"})
    assert r.status_code == 423
    # Hết 15 phút thì vào lại được
    with SessionLocal() as db:
        db.execute(update(Account).values(locked_until=datetime.now() - timedelta(seconds=1)))
        db.commit()
    assert c.post("/api/login", json={"code": "AD01", "password": "Abc12345"}).status_code == 200
    logs = client.get("/api/logs?action=Tạm khóa tài khoản").json()["rows"]
    assert len(logs) == 1 and "AD01" in logs[0]["detail"]


def test_unknown_code_same_message(client):
    r = new_client().post("/api/login", json={"code": "KHONGCO", "password": "Abc12345"})
    assert r.status_code == 401 and "Sai mã nhân viên hoặc mật khẩu" in r.json()["detail"]


def test_c10_idle_logout(client):
    assert client.get("/api/me").status_code == 200
    with SessionLocal() as db:
        db.execute(update(LoginSession).values(last_seen=datetime.now() - timedelta(minutes=31)))
        db.commit()
    r = client.get("/api/me")
    assert r.status_code == 401 and "30 phút" in r.json()["detail"]


def test_security_numbers_editable(client):
    s = client.get("/api/settings").json()
    assert (s["max_fail"], s["lock_min"], s["idle_min"]) == (5, 15, 30)
    r = client.put("/api/settings", json={"start": 100, "good": 100, "fair": 80, "max_fail": 3, "lock_min": 5, "idle_min": 10})
    assert r.status_code == 200 and r.json()["max_fail"] == 3
    c = new_client()
    for _ in range(2):
        assert c.post("/api/login", json={"code": "AD01", "password": "sai"}).status_code == 401
    r = c.post("/api/login", json={"code": "AD01", "password": "sai"})
    assert r.status_code == 423 and "5 phút" in r.json()["detail"]
    bad = client.put("/api/settings", json={"start": 100, "good": 100, "fair": 80, "max_fail": 0, "lock_min": 5, "idle_min": 10})
    assert bad.status_code == 400


def test_password_never_returned_and_hashed(client):
    with SessionLocal() as db:
        h = db.query(Account).first().password_hash
    assert "Abc12345" not in h and h.startswith("scrypt$")
    assert "password" not in str(client.get("/api/accounts").json())
