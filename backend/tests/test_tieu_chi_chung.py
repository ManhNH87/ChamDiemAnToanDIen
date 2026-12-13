"""GĐ3: bộ tiêu chí chung Phụ lục VI, hai loại điểm, liên đới, xử lý đặc biệt (C22–C29)"""
import json
from pathlib import Path

import pytest

from app import logic
from tests.helpers import board_rows, make_dept, make_emp, upload, user_client, xlsx

FILE = Path(__file__).parent / "fixtures" / "tieu-chi-chung-v2.json"
TODAY = logic.today()
MONTH = logic.month_of(TODAY)


def next_month(month: str, k: int = 1) -> str:
    i = logic.month_index(month) + k
    return f"{i % 12 + 1:02d}/{i // 12}"


def import_json(client, data: bytes | None = None, name="tieu-chi.json"):
    return client.post("/api/criteria/common/import", files={"file": (name, data or FILE.read_bytes(), "application/json")})


@pytest.fixture
def org(client):
    """Bộ tiêu chí chung, Phân xưởng Vận hành có NV001, NV002 và Trưởng đơn vị QL01"""
    assert import_json(client).status_code == 200
    d = make_dept(client)
    ql = make_emp(client, d, "QL01", "Nguyễn Hữu Phước")
    nv1 = make_emp(client, d, "NV001", "Nguyễn Văn An")
    nv2 = make_emp(client, d, "NV002", "Lê Văn Bình")
    assert client.put(f"/api/depts/{d}/head", json={"head_id": ql}).status_code == 200
    crit = {c["code"]: c["id"] for c in client.get("/api/criteria/common").json()}
    return client, d, {"QL01": ql, "NV001": nv1, "NV002": nv2}, crit


def deduct(client, crit_id, emp=None, **extra):
    data = {"criterion_id": crit_id, "date": TODAY.isoformat(), **extra}
    if emp:
        data["employee_id"] = emp
    return client.post("/api/deductions", data=data)


def scores(client, month=MONTH):
    return {r["employee"]["code"]: r for r in board_rows(client, month)}


def collective(client, dept, month=MONTH):
    return next(x for x in client.get(f"/api/board?month={month}").json()["collective"] if x["dept_id"] == dept)


def test_c22_import_common_catalog(client):
    r = import_json(client).json()
    assert (r["added"], r["updated"], r["errors"], r["total"]) == (171, 0, [], 171)
    rows = client.get("/api/criteria/common").json()
    assert len(rows) == 171
    assert sum(1 for c in rows if c["ld_mode"] == "MANDATORY") == 42
    b = next(c for c in rows if c["code"] == "B.IV.01")
    assert (b["atd"], b["htnv"]) == (0, 10)
    assert next(c for c in rows if c["code"] == "B.V.06")["unit_only"]
    assert sum(1 for c in rows if c["kpi"]) == 20
    # Nhập lại: vẫn 171, ghi đè
    r = import_json(client).json()
    assert (r["added"], r["updated"], r["total"]) == (0, 171, 171)


def test_r13_bad_rows_are_listed(client):
    data = {"data": [
        {"ma_tieu_chi": "", "hanh_vi_vi_pham": "a", "diem_tru_atd": 1, "diem_tru_htnv": 1},
        {"ma_tieu_chi": "X.1", "hanh_vi_vi_pham": "a", "diem_tru_atd": -5, "diem_tru_htnv": 1},
        {"ma_tieu_chi": "X.2", "hanh_vi_vi_pham": "a", "diem_tru_atd": 5, "diem_tru_htnv": None,
         "muc_do_lien_doi": {"mode": "SOMETIMES", "mo_ta": ""}},
        {"ma_tieu_chi": "X.3", "hanh_vi_vi_pham": "a", "diem_tru_atd": 5, "diem_tru_htnv": "",
         "xu_ly_dac_biet": {"rule_code": "MAGIC"}},
        {"ma_tieu_chi": "X.4", "hanh_vi_vi_pham": "Đúng", "diem_tru_atd": 5, "diem_tru_htnv": "",
         "pham_vi_ap_dung": ["CA_NHAN", "CONG_TY"], "muc_do_lien_doi": {"mode": "NONE", "mo_ta": "x"}},
    ]}
    r = import_json(client, json.dumps(data).encode()).json()
    assert r["added"] == 1 and len(r["errors"]) == 4
    assert r["errors"][0] == "Dòng 1: thiếu mã tiêu chí"
    x4 = client.get("/api/criteria/common").json()[0]
    assert (x4["code"], x4["atd"], x4["htnv"], x4["kpi"]) == ("X.4", 5, 0, True)  # ô trống tính là 0


def test_import_common_from_excel(client):
    from app.catalog import TEMPLATE_HEADERS
    rows = [TEMPLATE_HEADERS,
            ["E.1", "E.1", "E - Thử", "", "Cá nhân, Đơn vị", "Toàn Công ty", "Vi phạm thử", "Lần", 20, None,
             "Gợi ý", "Gợi ý liên đới Trưởng đơn vị / Tập thể Phòng/PX", "", "", ""]]
    r = client.post("/api/criteria/common/import", files=upload(xlsx(rows))).json()
    assert r["added"] == 1, r
    c = client.get("/api/criteria/common").json()[0]
    assert (c["scopes"], c["ld_mode"], c["rule"], c["htnv"]) == (["CA_NHAN", "DON_VI"], "OPTIONAL", "STANDARD", 0)


def test_c23_two_scores(org):
    client, d, e, crit = org
    assert deduct(client, crit["D.I.01.1"], e["NV001"]).status_code == 200
    r = scores(client)["NV001"]
    assert (r["atd"], r["grade_atd"], r["htnv"], r["grade_htnv"]) == (80, "fair", 100, "good")


def test_c24_mandatory_joint_and_cancel(org):
    client, d, e, crit = org
    res = deduct(client, crit["A.I.04.3"], e["NV001"]).json()
    s = scores(client)
    assert (s["NV001"]["atd"], s["NV001"]["htnv"]) == (0, 0)
    assert (s["QL01"]["atd"], s["QL01"]["htnv"]) == (50, 50)
    col = collective(client, d)
    assert (col["atd"], col["htnv"], col["count"]) == (50, 50, 1)
    # Lượt liên đới của QL01 ghi do lỗi của ai, QL01 thấy trong Điểm của tôi
    lead = [x for x in client.get(f"/api/deductions?month={MONTH}").json() if x["kind"] == "lead"][0]
    assert (lead["employee_code"], lead["of_code"], lead["of_name"]) == ("QL01", "NV001", "Nguyễn Văn An")
    # Hủy lượt cá nhân: cả ba trở về 100
    assert client.post(f"/api/deductions/{res['id']}/cancel", json={"reason": "Nhầm"}).status_code == 200
    s = scores(client)
    assert (s["NV001"]["atd"], s["QL01"]["atd"], collective(client, d)["atd"]) == (100, 100, 100)


def test_head_can_send_feedback_on_joint_deduction(org):
    client, d, e, crit = org
    deduct(client, crit["A.I.04.3"], e["NV001"])
    ql = user_client(client, e["QL01"], "QL01", group="staff")
    mine = ql.get(f"/api/me/summary?month={MONTH}").json()["deductions"]
    assert len(mine) == 1 and mine[0]["kind"] == "lead" and mine[0]["can_feedback"]
    assert ql.post(f"/api/deductions/{mine[0]['id']}/feedback", json={"text": "Tôi không có mặt"}).status_code == 200


def test_r12_head_is_violator_or_missing(org):
    client, d, e, crit = org
    deduct(client, crit["A.I.04.3"], e["QL01"])  # Trưởng đơn vị vi phạm: không trừ liên đới lần nữa
    assert scores(client)["QL01"]["atd"] == 0
    assert collective(client, d)["atd"] == 50
    # Phòng chưa có Trưởng đơn vị: vẫn lưu cá nhân và Tập thể, có cảnh báo
    d2 = make_dept(client, "Phân xưởng Sửa chữa")
    nv = make_emp(client, d2, "NV010", "Trần Văn Hải")
    res = deduct(client, crit["A.I.04.3"], nv).json()
    assert res["warnings"] == ["Phân xưởng Sửa chữa chưa có Trưởng đơn vị: chỉ trừ cá nhân và Tập thể."]
    assert collective(client, d2)["atd"] == 50


def test_c25_progressive(org):
    client, d, e, crit = org
    assert deduct(client, crit["A.II.03.1"], e["NV001"]).status_code == 200
    p = client.get(f"/api/deductions/preview?criterion_id={crit['A.II.03.1']}&employee_id={e['NV001']}&date={TODAY}").json()
    assert p["progressive"]["criterion"]["code"] == "A.II.03.2"
    assert "Tái phạm trong tháng" in p["progressive"]["message"]
    # Người khác chưa vi phạm thì không gợi ý
    p2 = client.get(f"/api/deductions/preview?criterion_id={crit['A.II.03.1']}&employee_id={e['NV002']}&date={TODAY}").json()
    assert p2["progressive"] is None
    assert deduct(client, crit["A.II.03.2"], e["NV001"]).status_code == 200
    r = scores(client)["NV001"]
    assert (r["atd"], r["htnv"]) == (-50, -50)


def test_c26_optional_joint(org):
    client, d, e, crit = org
    deduct(client, crit["B.V.04.2"], e["NV001"])
    s = scores(client)
    assert (s["NV001"]["atd"], s["QL01"]["atd"], collective(client, d)["atd"]) == (50, 100, 100)
    deduct(client, crit["B.V.04.2"], e["NV002"], collective="true")
    s = scores(client)
    assert (s["NV002"]["atd"], s["QL01"]["atd"]) == (50, 100)
    col = collective(client, d)
    assert (col["atd"], col["htnv"]) == (75, 75)


def test_optional_collective_only_has_no_head_box(org):
    client, d, e, crit = org
    c = next(x for x in client.get("/api/criteria/common").json()
             if x["ld_mode"] == "OPTIONAL" and x["ld_desc"].startswith("Ghi nhận điểm thi đua"))
    assert not c["lead_allowed"]
    deduct(client, c["id"], e["NV001"], lead="true", collective="true")
    assert scores(client)["QL01"]["atd"] == 100
    assert collective(client, d)["count"] == 1


def test_c27_custom_score(org):
    client, d, e, crit = org
    r = deduct(client, crit["K.01"], e["NV001"], custom_points=5, bb_no="BB-01/2026", bb_text="Hội đồng họp")
    assert r.status_code == 400 and r.json()["detail"] == "Điểm từ 10 đến 100."
    r = deduct(client, crit["K.01"], e["NV001"], custom_points=40)
    assert r.status_code == 400 and "biên bản" in r.json()["detail"]
    r = deduct(client, crit["K.01"], e["NV001"], custom_points=40, bb_no="BB-01/2026", bb_text="Hội đồng họp")
    assert r.status_code == 200 and (r.json()["atd"], r.json()["htnv"], r.json()["bb_no"], r.json()["kpi"]) == (40, 40, "BB-01/2026", True)
    s = scores(client)["NV001"]
    assert (s["atd"], s["htnv"]) == (60, 60)


def test_c28_cut_htnv(org):
    client, d, e, crit = org
    assert deduct(client, crit["I.02"], e["NV001"]).status_code == 400  # thiếu số tháng
    assert deduct(client, crit["I.02"], e["NV001"], cut_months=7).status_code == 400
    assert deduct(client, crit["I.02"], e["NV001"], cut_months=3).status_code == 200
    s = scores(client)["NV001"]
    assert (s["htnv"], s["cut"]) == (0, False)
    for k in (1, 2, 3):
        s = scores(client, next_month(MONTH, k))["NV001"]
        assert (s["htnv"], s["cut"], s["atd"]) == (0, True, 100)
    s = scores(client, next_month(MONTH, 4))["NV001"]
    assert (s["htnv"], s["cut"]) == (100, False)


def test_c29_unit_only_deducts_head(org):
    client, d, e, crit = org
    assert deduct(client, crit["B.V.06"]).status_code == 400  # chưa chọn phòng
    r = deduct(client, crit["B.V.06"], dept_id=d)
    assert r.status_code == 200 and r.json()["employee_code"] == "QL01"
    s = scores(client)
    assert (s["QL01"]["atd"], s["QL01"]["htnv"], s["NV001"]["atd"]) == (50, 50, 100)
    assert collective(client, d)["count"] == 0
    assert len(client.get(f"/api/deductions?month={MONTH}").json()) == 1


def test_c30_kpi_flag(org):
    client, d, e, crit = org
    r = deduct(client, crit["C.I.01"], e["NV001"]).json()
    assert r["kpi"]
    rows = client.get(f"/api/deductions?month={MONTH}").json()
    assert [x["kpi"] for x in rows if x["kind"] == "personal"] == [True]
    assert not any(x["kpi"] for x in rows if x["kind"] != "personal")


def test_head_must_belong_to_dept(org):
    client, d, e, crit = org
    d2 = make_dept(client, "Phòng Tài chính")
    assert client.put(f"/api/depts/{d2}/head", json={"head_id": e["NV001"]}).status_code == 400
    assert client.put(f"/api/depts/{d}/head", json={"head_id": None}).json()["head_id"] is None


def test_common_criterion_cannot_be_edited_directly(org):
    client, d, e, crit = org
    r = client.put(f"/api/criteria/{crit['A.I.01']}", json={"dept_id": d, "code": "A.I.01", "content": "x", "points": 1})
    assert r.status_code == 400


def test_lien_doi_rate_setting(org):
    client, d, e, crit = org
    s = client.get("/api/settings").json()
    assert s["lien_doi"] == 50
    assert client.put("/api/settings", json={**s, "lien_doi": 30}).status_code == 200
    deduct(client, crit["A.I.04.3"], e["NV001"])
    assert scores(client)["QL01"]["atd"] == 70
    assert client.put("/api/settings", json={**s, "lien_doi": 120}).status_code == 400


def test_old_style_dept_criteria_count_as_atd(client):
    d = make_dept(client)
    nv = make_emp(client, d)
    c = client.post("/api/criteria", json={"dept_id": d, "code": "VH-01", "content": "Thử", "points": 10}).json()
    assert (c["atd"], c["htnv"]) == (10, 0)
    client.post("/api/deductions", data={"employee_id": nv, "criterion_id": c["id"], "date": TODAY.isoformat()})
    r = scores(client)["NV001"]
    assert (r["score"], r["atd"], r["htnv"]) == (90, 90, 100)
    # Danh sách khi trừ điểm gồm bộ chung (nếu có) và tiêu chí riêng của phòng
    assert [x["code"] for x in client.get(f"/api/criteria/for-deduct?dept_id={d}").json()] == ["VH-01"]


def test_manager_cannot_use_other_dept_unit_only(org):
    client, d, e, crit = org
    d2 = make_dept(client, "Phân xưởng Sửa chữa")
    m = make_emp(client, d2, "QL02", "Trịnh Văn Quang")
    mc = user_client(client, m, "QL02", dept_ids=[d2])
    assert mc.post("/api/deductions", data={"criterion_id": crit["B.V.06"], "date": TODAY.isoformat(), "dept_id": d}).status_code == 403
