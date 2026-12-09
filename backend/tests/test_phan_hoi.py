"""F12, F13, F15: phản hồi lượt bị trừ, trả lời, nhật ký thao tác"""
from datetime import timedelta

import pytest
from sqlalchemy import update

from app import logic
from app.database import SessionLocal
from app.models import Deduction
from tests.helpers import make_crit, make_dept, make_emp, user_client

TODAY = logic.today()
MONTH = logic.month_of(TODAY)


@pytest.fixture
def org(client):
    vh = make_dept(client, "Phân xưởng Vận hành")
    sc = make_dept(client, "Phân xưởng Sửa chữa")
    ql = make_emp(client, vh, "QL01", "Trần Quản Lý")
    nv = make_emp(client, vh, "NV002", "Lê Văn Bình")
    ql2 = make_emp(client, sc, "QL02", "Quản Lý Sửa Chữa")
    c1 = make_crit(client, vh, "VH-01", 10)
    c2 = make_crit(client, vh, "VH-02", 5, "Không treo biển báo")
    mgr = user_client(client, ql, "QL01", "manager", [vh])
    mgr2 = user_client(client, ql2, "QL02", "manager", [sc])
    staff = user_client(client, nv, "NV002", "staff")
    return dict(admin=client, mgr=mgr, mgr2=mgr2, staff=staff, nv=nv, c1=c1, c2=c2)


def deduct(c, e, crit):
    r = c.post("/api/deductions", data={"employee_id": e, "criterion_id": crit, "date": TODAY.isoformat()})
    assert r.status_code == 200, r.text
    return r.json()["id"]


def score(staff):
    return staff.get(f"/api/me/summary?month={MONTH}").json()["score"]


def test_c13_feedback_then_cancel_restores_points(org):
    mgr, staff = org["mgr"], org["staff"]
    i = deduct(mgr, org["nv"], org["c1"])
    deduct(mgr, org["nv"], org["c2"])
    assert score(staff) == 85
    assert staff.post(f"/api/deductions/{i}/feedback", json={"text": "  "}).status_code == 400
    r = staff.post(f"/api/deductions/{i}/feedback", json={"text": "Hôm đó tôi có đeo găng"})
    assert r.status_code == 200 and r.json()["feedback"]["text"] == "Hôm đó tôi có đeo găng" and not r.json()["can_feedback"]
    # Mỗi lượt chỉ phản hồi một lần
    again = staff.post(f"/api/deductions/{i}/feedback", json={"text": "Lần 2"})
    assert again.status_code == 400 and "một lần" in again.json()["detail"]
    pend = mgr.get(f"/api/deductions?month={MONTH}&pending=true").json()
    assert [d["id"] for d in pend] == [i] and pend[0]["can_reply"]
    # Quản lý phòng khác không thấy, không trả lời được
    assert org["mgr2"].get(f"/api/deductions?month={MONTH}&pending=true").json() == []
    assert org["mgr2"].post(f"/api/deductions/{i}/reply", json={"choice": "keep", "reason": "x"}).status_code == 404
    assert mgr.post(f"/api/deductions/{i}/reply", json={"choice": "cancel", "reason": " "}).status_code == 400
    r = mgr.post(f"/api/deductions/{i}/reply", json={"choice": "cancel", "reason": "Xem lại camera, có đeo găng"})
    assert r.status_code == 200 and r.json()["status"] == "cancelled" and r.json()["feedback"]["reply"] == "cancel"
    assert score(staff) == 95  # cộng lại đúng 10 điểm
    assert mgr.get(f"/api/deductions?month={MONTH}&pending=true").json() == []
    assert mgr.post(f"/api/deductions/{i}/reply", json={"choice": "keep", "reason": "x"}).status_code == 400


def test_reply_keep_shows_reason_to_staff(org):
    mgr, staff = org["mgr"], org["staff"]
    i = deduct(mgr, org["nv"], org["c1"])
    staff.post(f"/api/deductions/{i}/feedback", json={"text": "Xin xem lại"})
    mgr.post(f"/api/deductions/{i}/reply", json={"choice": "keep", "reason": "Có ảnh chụp vi phạm"})
    d = staff.get(f"/api/me/summary?month={MONTH}").json()["deductions"][0]
    assert d["status"] == "active" and d["feedback"]["reply"] == "keep"
    assert d["feedback"]["reply_reason"] == "Có ảnh chụp vi phạm" and d["feedback"]["replied_by"] == "Trần Quản Lý"
    assert score(staff) == 90


def test_feedback_rules(org):
    admin, mgr, staff = org["admin"], org["mgr"], org["staff"]
    i = deduct(mgr, org["nv"], org["c1"])
    # Không phản hồi lượt của người khác
    other = deduct(mgr, org["nv"], org["c2"])
    assert org["mgr2"].post(f"/api/deductions/{other}/feedback", json={"text": "x"}).status_code == 404
    # Lượt đã hủy thì không phản hồi
    mgr.post(f"/api/deductions/{other}/cancel", json={"reason": "Nhầm"})
    assert staff.post(f"/api/deductions/{other}/feedback", json={"text": "x"}).status_code == 400
    # Tháng đã khóa thì không phản hồi, quản lý không trả lời được, quản trị viên được
    staff.post(f"/api/deductions/{i}/feedback", json={"text": "Xin xem lại"})
    prev = TODAY.replace(day=1) - timedelta(days=2)
    with SessionLocal() as db:
        db.execute(update(Deduction).where(Deduction.id == i).values(date=prev))
        db.commit()
    r = mgr.post(f"/api/deductions/{i}/reply", json={"choice": "keep", "reason": "x"})
    assert r.status_code == 403 and "Tháng đã khóa" in r.json()["detail"]
    assert admin.post(f"/api/deductions/{i}/reply", json={"choice": "keep", "reason": "Giữ"}).status_code == 200


def test_c16_log_records_actions(org):
    admin, mgr, staff = org["admin"], org["mgr"], org["staff"]
    a = deduct(mgr, org["nv"], org["c1"])
    b = deduct(mgr, org["nv"], org["c2"])
    mgr.post(f"/api/deductions/{b}/cancel", json={"reason": "Ghi nhầm"})
    staff.post(f"/api/deductions/{a}/feedback", json={"text": "Xin xem lại"})
    mgr.post(f"/api/deductions/{a}/reply", json={"choice": "keep", "reason": "Có ảnh"})
    data = admin.get("/api/logs").json()
    acts = [(r["who"], r["action"]) for r in data["rows"]]
    for x in [("Trần Quản Lý", "Trừ điểm"), ("Trần Quản Lý", "Hủy lượt trừ"), ("Lê Văn Bình", "Gửi phản hồi"),
              ("Trần Quản Lý", "Trả lời phản hồi"), ("Quản Trị Viên", "Tạo tài khoản"), ("Quản Trị Viên", "Khởi tạo hệ thống")]:
        assert x in acts, x
    assert all(r["at"] for r in data["rows"])
    assert "Trừ điểm" in data["actions"]
    only = admin.get("/api/logs?action=Hủy lượt trừ").json()["rows"]
    assert len(only) == 1 and "Ghi nhầm" in only[0]["detail"]
    # Không có chức năng xóa hay sửa nhật ký
    assert admin.delete("/api/logs").status_code in (404, 405)
    assert mgr.get("/api/logs").status_code == 403
