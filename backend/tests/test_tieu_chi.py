from tests.helpers import make_crit, make_dept, upload, xlsx

HEAD = ["Mã tiêu chí", "Nội dung", "Nhóm", "Số điểm trừ"]


def test_c2_import_skips_row_without_code(client):
    d = make_dept(client)
    data = xlsx([HEAD, ["VH-01", "Không đeo găng", "Bảo hộ", 5], ["VH-02", "Không treo biển báo", "Quy trình", "2,5"], [None, "Thiếu mã", "", 3]])
    r = client.post("/api/criteria/import", data={"dept_id": d}, files=upload(data)).json()
    assert r == {"added": 2, "updated": 0, "errors": ["Dòng 4: thiếu mã tiêu chí"]}
    crit = client.get(f"/api/criteria?dept_id={d}").json()
    assert [(c["code"], c["points"]) for c in crit] == [("VH-01", 5), ("VH-02", 2.5)]


def test_c3_reimport_overwrites_by_code(client):
    d = make_dept(client)
    client.post("/api/criteria/import", data={"dept_id": d}, files=upload(xlsx([HEAD, ["VH-01", "Không đeo găng", "Bảo hộ", 5]])))
    r = client.post("/api/criteria/import", data={"dept_id": d}, files=upload(xlsx([HEAD, ["VH-01", "Không đeo găng, ủng", "Bảo hộ", 10]]))).json()
    assert r["added"] == 0 and r["updated"] == 1
    crit = client.get(f"/api/criteria?dept_id={d}").json()
    assert len(crit) == 1 and crit[0]["points"] == 10 and crit[0]["content"] == "Không đeo găng, ủng"


def test_same_code_allowed_in_other_dept(client):
    a, b = make_dept(client, "A"), make_dept(client, "B")
    make_crit(client, a, "X-01")
    make_crit(client, b, "X-01")
    r = client.post("/api/criteria", json={"dept_id": a, "code": "X-01", "content": "trùng", "points": 1})
    assert r.status_code == 400


def test_points_must_be_positive(client):
    d = make_dept(client)
    r = client.post("/api/criteria", json={"dept_id": d, "code": "X", "content": "a", "points": 0})
    assert r.status_code == 400
    data = xlsx([HEAD, ["X-1", "a", "", "abc"], ["X-2", "b", "", -1]])
    r = client.post("/api/criteria/import", data={"dept_id": d}, files=upload(data)).json()
    assert r["added"] == 0 and len(r["errors"]) == 2


def test_deactivate(client):
    d = make_dept(client)
    c = make_crit(client, d)
    assert client.post(f"/api/criteria/{c}/active?active=false").json()["active"] is False


def test_template(client):
    r = client.get("/api/criteria/template")
    assert r.status_code == 200 and r.content[:2] == b"PK"
