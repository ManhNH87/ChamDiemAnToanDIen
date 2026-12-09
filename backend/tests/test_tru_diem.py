from datetime import date, timedelta

import pytest

from app import logic
from tests.helpers import make_crit, make_dept, make_emp

TODAY = logic.today()
MONTH = logic.month_of(TODAY)


@pytest.fixture
def setup(client):
    d = make_dept(client)
    e = make_emp(client, d)
    c1 = make_crit(client, d, "VH-01", 10)
    c2 = make_crit(client, d, "VH-02", 5, "Không treo biển báo")
    c3 = make_crit(client, d, "VH-03", 15, "Không có phiếu công tác")
    return client, d, e, c1, c2, c3


def deduct(client, e, c, day=None, **extra):
    return client.post("/api/deductions", data={"employee_id": e, "criterion_id": c, "date": (day or TODAY).isoformat(), **extra})


def row(client, month=MONTH):
    return client.get(f"/api/board?month={month}").json()["rows"][0]


def test_c4_to_c6_scores_and_grades(setup):
    client, d, e, c1, c2, c3 = setup
    assert deduct(client, e, c1).status_code == 200
    r2 = deduct(client, e, c2)
    r = row(client)
    assert (r["count"], r["lost"], r["score"], r["grade"]) == (2, 15, 85, "fair")  # C4
    # C5: hủy VH-02 thì còn 90
    res = client.post(f"/api/deductions/{r2.json()['id']}/cancel", json={"reason": "Ghi nhầm"}).json()
    assert res["status"] == "cancelled" and res["cancel_reason"] == "Ghi nhầm"
    assert row(client)["score"] == 90
    # C6: trừ thêm 15 thì còn 75, Cần nhắc nhở
    deduct(client, e, c3)
    r = row(client)
    assert r["score"] == 75 and r["grade"] == "warn"


def test_c7_new_month_starts_full(setup):
    client, d, e, c1, *_ = setup
    deduct(client, e, c1)
    nxt = logic.last_months(1, MONTH)[0]
    m, y = (int(x) for x in MONTH.split("/"))
    nxt = f"{m % 12 + 1:02d}/{y + (m == 12)}"
    r = row(client, nxt)
    assert r["score"] == 100 and r["grade"] == "good"
    assert row(client)["score"] == 90


def test_past_month_counts_in_its_month_and_is_locked(setup):
    client, d, e, c1, *_ = setup
    prev_day = TODAY.replace(day=1) - timedelta(days=1)
    res = deduct(client, e, c1, prev_day).json()
    assert res["locked"] is True
    assert row(client, logic.month_of(prev_day))["score"] == 90
    assert row(client)["score"] == 100


def test_r3_future_date_blocked(setup):
    client, d, e, c1, *_ = setup
    r = deduct(client, e, c1, TODAY + timedelta(days=1))
    assert r.status_code == 400 and "sau hôm nay" in r.json()["detail"]


def test_r4_duplicate_needs_confirm(setup):
    client, d, e, c1, *_ = setup
    deduct(client, e, c1)
    assert deduct(client, e, c1).status_code == 409
    assert deduct(client, e, c1, confirm_duplicate="true").status_code == 200
    assert row(client)["count"] == 2


def test_c8_r7_left_employee_cannot_be_deducted_but_history_stays(setup):
    client, d, e, c1, *_ = setup
    deduct(client, e, c1)
    client.post(f"/api/employees/{e}/leave")
    r = deduct(client, e, c1, confirm_duplicate="true")
    assert r.status_code == 400 and "nghỉ việc" in r.json()["detail"]
    rows = client.get(f"/api/board?month={MONTH}").json()["rows"]
    assert len(rows) == 1 and rows[0]["employee"]["active"] is False and rows[0]["score"] == 90


def test_left_employee_without_deductions_not_on_board(setup):
    client, d, e, *_ = setup
    client.post(f"/api/employees/{e}/leave")
    assert client.get(f"/api/board?month={MONTH}").json()["rows"] == []


def test_criterion_must_match_employee_dept(setup):
    client, d, e, *_ = setup
    other = make_dept(client, "Phòng khác")
    c = make_crit(client, other, "K-01", 5)
    r = deduct(client, e, c)
    assert r.status_code == 400


def test_points_frozen_when_criterion_changes(setup):
    client, d, e, c1, *_ = setup
    deduct(client, e, c1)
    client.put(f"/api/criteria/{c1}", json={"dept_id": d, "code": "VH-01", "content": "Mới", "points": 20})
    assert row(client)["score"] == 90


def test_photo_upload_and_download(setup):
    client, d, e, c1, *_ = setup
    r = client.post("/api/deductions", data={"employee_id": e, "criterion_id": c1, "date": TODAY.isoformat()},
                    files={"photo": ("anh.jpg", b"\xff\xd8\xffdata", "image/jpeg")}).json()
    assert r["photo"] is True
    got = client.get(f"/api/deductions/{r['id']}/photo")
    assert got.status_code == 200 and got.content == b"\xff\xd8\xffdata"
    bad = client.post("/api/deductions", data={"employee_id": e, "criterion_id": c1, "date": TODAY.isoformat(), "confirm_duplicate": "true"},
                      files={"photo": ("x.exe", b"MZ", "application/octet-stream")})
    assert bad.status_code == 400


def test_cancel_needs_reason_and_once(setup):
    client, d, e, c1, *_ = setup
    i = deduct(client, e, c1).json()["id"]
    assert client.post(f"/api/deductions/{i}/cancel", json={"reason": " "}).status_code == 400
    assert client.post(f"/api/deductions/{i}/cancel", json={"reason": "Nhầm"}).status_code == 200
    assert client.post(f"/api/deductions/{i}/cancel", json={"reason": "Nhầm"}).status_code == 400


def test_decimal_points_and_negative_score(setup):
    client, d, e, *_ = setup
    half = make_crit(client, d, "VH-07", 2.5)
    big = make_crit(client, d, "VH-99", 115)
    deduct(client, e, half)
    assert row(client)["score"] == 97.5
    deduct(client, e, big)
    assert row(client)["score"] == -17.5


def test_summary_history_and_list(setup):
    client, d, e, c1, *_ = setup
    deduct(client, e, c1, note="Tủ 6kV")
    s = client.get(f"/api/employees/{e}/summary?month={MONTH}").json()
    assert s["score"] == 90 and len(s["history"]) == 6 and s["history"][0]["month"] == MONTH
    assert s["deductions"][0]["note"] == "Tủ 6kV" and s["deductions"][0]["employee_code"] == "NV001"
    lst = client.get(f"/api/deductions?month={MONTH}&dept_id={d}").json()
    assert len(lst) == 1


def test_settings_change_grades(setup):
    client, d, e, c1, *_ = setup
    deduct(client, e, c1)  # 90
    assert row(client)["grade"] == "fair"
    assert client.put("/api/settings", json={"start": 100, "good": 90, "fair": 80}).status_code == 200
    assert row(client)["grade"] == "good"
    assert client.put("/api/settings", json={"start": 100, "good": 80, "fair": 90}).status_code == 400


def test_bad_month(client):
    assert client.get("/api/board?month=13/2026").status_code == 400
    assert date(2026, 12, 1) == logic.month_range("12/2026")[0]
    assert logic.month_range("12/2026")[1] == date(2027, 1, 1)
