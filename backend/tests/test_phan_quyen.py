"""F9, F10, F11, F21, R1, R2: người dùng, nhóm quyền, phạm vi phòng, khóa tháng cũ"""
from datetime import timedelta

import pytest
from sqlalchemy import update

from app import logic
from app.database import SessionLocal
from app.models import Deduction
from tests.helpers import login, make_account, make_crit, make_dept, make_emp, new_client, user_client

TODAY = logic.today()
MONTH = logic.month_of(TODAY)


@pytest.fixture
def org(client):
    """Hai phòng; QL01 quản lý Vận hành; NV002 nhân viên Vận hành; NV101 thuộc Sửa chữa"""
    vh = make_dept(client, "Phân xưởng Vận hành")
    sc = make_dept(client, "Phân xưởng Sửa chữa")
    ql = make_emp(client, vh, "QL01", "Trần Quản Lý")
    nv = make_emp(client, vh, "NV002", "Lê Văn Bình")
    other = make_emp(client, sc, "NV101", "Phạm Sửa Chữa")
    c_vh = make_crit(client, vh, "VH-01", 10)
    c_sc = make_crit(client, sc, "SC-01", 5)
    mgr = user_client(client, ql, "QL01", "manager", [vh])
    return dict(admin=client, mgr=mgr, vh=vh, sc=sc, ql=ql, nv=nv, other=other, c_vh=c_vh, c_sc=c_sc)


def deduct(c, e, crit, day=None):
    return c.post("/api/deductions", data={"employee_id": e, "criterion_id": crit, "date": (day or TODAY).isoformat()})


def test_c11_r1_manager_sees_only_own_dept(org):
    mgr = org["mgr"]
    codes = {e["code"] for e in mgr.get("/api/employees").json()}
    assert codes == {"QL01", "NV002"}
    assert {r["employee"]["code"] for r in mgr.get(f"/api/board?month={MONTH}").json()["rows"]} == {"QL01", "NV002"}
    assert [d["id"] for d in mgr.get("/api/depts").json()] == [org["vh"]]
    assert mgr.get(f"/api/criteria?dept_id={org['sc']}").status_code == 403
    r = deduct(mgr, org["other"], org["c_sc"])
    assert r.status_code == 403 and "phòng mình" in r.json()["detail"]
    r = deduct(mgr, org["nv"], org["c_vh"])
    assert r.status_code == 200 and r.json()["by"] == "Trần Quản Lý"
    assert mgr.get(f"/api/deductions?month={MONTH}&dept_id={org['sc']}").status_code == 403
    assert mgr.get(f"/api/employees/{org['other']}/summary?month={MONTH}").status_code == 403


def test_c12_staff_only_sees_own_score(org):
    admin = org["admin"]
    i = deduct(admin, org["nv"], org["c_vh"]).json()["id"]
    staff = user_client(admin, org["nv"], "NV002", "staff")
    assert staff.get("/api/me").json()["perms"] == ["self"]
    for url in [f"/api/board?month={MONTH}", "/api/employees", f"/api/deductions?month={MONTH}", "/api/accounts", "/api/logs",
                f"/api/criteria?dept_id={org['vh']}"]:
        assert staff.get(url).status_code == 403, url
    assert deduct(staff, org["nv"], org["c_vh"]).status_code == 403
    assert staff.post(f"/api/deductions/{i}/cancel", json={"reason": "x"}).status_code == 403
    mine = staff.get(f"/api/me/summary?month={MONTH}").json()
    assert mine["score"] == 90 and mine["employee"]["code"] == "NV002" and mine["deductions"][0]["can_feedback"]
    assert staff.get(f"/api/employees/{org['ql']}/summary?month={MONTH}").status_code == 403


def test_manager_cancels_only_own_deductions(org):
    admin, mgr = org["admin"], org["mgr"]
    by_admin = deduct(admin, org["nv"], org["c_vh"]).json()
    assert by_admin["can_cancel"] is True
    seen = mgr.get(f"/api/deductions?month={MONTH}").json()[0]
    assert seen["can_cancel"] is False
    r = mgr.post(f"/api/deductions/{by_admin['id']}/cancel", json={"reason": "x"})
    assert r.status_code == 403 and "chính mình" in r.json()["detail"]
    own = deduct(mgr, org["ql"], org["c_vh"]).json()
    assert own["can_cancel"] is True
    assert mgr.post(f"/api/deductions/{own['id']}/cancel", json={"reason": "Ghi nhầm"}).status_code == 200


def test_c14_r2_locked_month_only_admin_cancels(org):
    admin, mgr = org["admin"], org["mgr"]
    i = deduct(mgr, org["nv"], org["c_vh"]).json()["id"]
    prev = TODAY.replace(day=1) - timedelta(days=3)
    with SessionLocal() as db:
        db.execute(update(Deduction).where(Deduction.id == i).values(date=prev))
        db.commit()
    r = mgr.post(f"/api/deductions/{i}/cancel", json={"reason": "Xin hủy"})
    assert r.status_code == 403 and "Tháng đã khóa" in r.json()["detail"]
    r = deduct(mgr, org["nv"], org["c_vh"], prev)
    assert r.status_code == 400 and "đã khóa" in r.json()["detail"]
    assert admin.post(f"/api/deductions/{i}/cancel", json={"reason": "Quản trị duyệt hủy"}).status_code == 200
    assert deduct(admin, org["nv"], org["c_vh"], prev).status_code == 200


def test_c15_remove_deduct_permission(org):
    admin = org["admin"]
    groups = {g["key"]: g for g in admin.get("/api/groups").json()}
    m = groups["manager"]
    assert "deduct" in m["perms"] and m["members"] == 1
    r = admin.put(f"/api/groups/{m['id']}", json={"name": m["name"], "perms": [p for p in m["perms"] if p != "deduct"]})
    assert r.status_code == 200 and "deduct" not in r.json()["perms"]
    mgr = login("QL01", "Xyz12345")
    assert "deduct" not in mgr.get("/api/me").json()["perms"]
    assert deduct(mgr, org["nv"], org["c_vh"]).status_code == 403
    log = admin.get("/api/logs?action=Đổi quyền").json()["rows"]
    assert any("bỏ Trừ điểm" in x["detail"] for x in log)
    # Nhóm Quản trị viên luôn đủ quyền
    a = groups["admin"]
    assert admin.put(f"/api/groups/{a['id']}", json={"name": a["name"], "perms": ["self"]}).status_code == 400


def test_custom_group_and_account_edit(org):
    admin = org["admin"]
    g = admin.post("/api/groups", json={"name": "Thanh tra an toàn", "perms": ["view-all", "export", "khong-co"]}).json()
    assert g["perms"] == ["export", "view-all"]
    acc = [a for a in admin.get("/api/accounts").json() if a["code"] == "QL01"][0]
    r = admin.put(f"/api/accounts/{acc['id']}", json={"group_id": g["id"], "dept_ids": []})
    assert r.json()["group_name"] == "Thanh tra an toàn"
    mgr = login("QL01", "Xyz12345")
    assert len(mgr.get(f"/api/board?month={MONTH}").json()["rows"]) == 4  # thấy cả công ty
    assert deduct(mgr, org["nv"], org["c_vh"]).status_code == 403
    me = [a for a in admin.get("/api/accounts").json() if a["code"] == "AD01"][0]
    assert admin.put(f"/api/accounts/{me['id']}", json={"group_id": g["id"], "dept_ids": []}).status_code == 400


def test_reset_password_and_lock(org):
    admin, mgr = org["admin"], org["mgr"]
    acc = [a for a in admin.get("/api/accounts").json() if a["code"] == "QL01"][0]
    assert acc["state"] == "ok" and acc["dept_names"] == ["Phân xưởng Vận hành"]
    assert admin.post(f"/api/accounts/{acc['id']}/reset", json={"password": "Reset123"}).json()["state"] == "must-change"
    assert mgr.get("/api/me").status_code == 401  # phiên cũ bị đăng xuất
    c = login("QL01", "Reset123")
    assert c.get("/api/me").json()["must_change"] is True
    assert admin.post(f"/api/accounts/{acc['id']}/lock?locked=true").json()["state"] == "locked"
    assert c.get("/api/me").status_code == 401
    assert new_client().post("/api/login", json={"code": "QL01", "password": "Reset123"}).status_code == 423
    assert admin.post(f"/api/accounts/{acc['id']}/lock?locked=false").json()["state"] == "must-change"
    me = [a for a in admin.get("/api/accounts").json() if a["code"] == "AD01"][0]
    assert admin.post(f"/api/accounts/{me['id']}/lock?locked=true").status_code == 400


def test_account_rules(org):
    admin = org["admin"]
    groups = {g["key"]: g["id"] for g in admin.get("/api/groups").json()}
    r = admin.post("/api/accounts", json={"employee_id": org["ql"], "group_id": groups["staff"], "password": "Abc12345"})
    assert r.status_code == 400 and "đã có tài khoản" in r.json()["detail"]
    r = admin.post("/api/accounts", json={"employee_id": org["nv"], "group_id": groups["staff"], "password": "abc"})
    assert r.status_code == 400


def test_leaving_locks_account(org):
    admin, mgr = org["admin"], org["mgr"]
    admin.post(f"/api/employees/{org['ql']}/leave")
    assert mgr.get("/api/me").status_code == 401
    r = new_client().post("/api/login", json={"code": "QL01", "password": "Xyz12345"})
    assert r.status_code == 423
    acc = [a for a in admin.get("/api/accounts").json() if a["code"] == "QL01"][0]
    assert acc["state"] == "locked"
    r = admin.post(f"/api/accounts/{acc['id']}/lock?locked=false")
    assert r.status_code == 400 and "nghỉ việc" in r.json()["detail"]
    me = [e for e in admin.get("/api/employees").json() if e["code"] == "AD01"][0]
    assert admin.post(f"/api/employees/{me['id']}/leave").status_code == 400


def test_c21_bulk_create_accounts(client):
    d = make_dept(client)
    ids = [make_emp(client, d, f"NV{i:03d}", f"Nhân viên {i}") for i in range(2, 151)]  # 149 + AD01 = 150
    for e in ids[:4]:  # AD01 và 4 người này: 5 người đã có tài khoản
        make_account(client, e, "manager", [d])
    for e in ids[-2:]:
        client.post(f"/api/employees/{e}/leave")
    r = client.post("/api/accounts/bulk", json={"password": "Ndt2026a"})
    assert r.json() == {"created": 143}
    accs = client.get("/api/accounts").json()
    assert len(accs) == 148 and sum(a["group_name"] == "Nhân viên" for a in accs) == 143
    c = new_client()
    assert c.post("/api/login", json={"code": "NV010", "password": "Ndt2026a"}).json()["must_change"] is True
    assert client.post("/api/accounts/bulk", json={"password": "Ndt2026a"}).json() == {"created": 0}
    assert client.post("/api/accounts/bulk", json={"password": "123"}).status_code == 400


def test_anonymous_blocked(anon):
    for url in ["/api/board?month=01/2026", "/api/employees", "/api/depts", "/api/accounts", "/api/settings"]:
        assert anon.get(url).status_code == 401, url
