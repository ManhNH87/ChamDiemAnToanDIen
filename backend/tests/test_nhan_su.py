from app import logic
from tests.helpers import make_dept, make_emp, upload, xlsx


def test_dept_crud_and_unique(client):
    d = make_dept(client)
    assert client.post("/api/depts", json={"name": "Phân xưởng Vận hành"}).status_code == 400
    r = client.put(f"/api/depts/{d}", json={"name": "PX Vận hành"})
    assert r.json()["name"] == "PX Vận hành"
    assert client.post("/api/depts", json={"name": "   "}).status_code == 400


def test_c1_new_employee_has_full_score(client):
    """C1: thêm phòng và NV001 thì NV001 có 100 điểm, Tốt"""
    d = make_dept(client)
    make_emp(client, d)
    month = logic.month_of(logic.today())
    rows = client.get(f"/api/board?month={month}").json()["rows"]
    assert len(rows) == 1
    assert rows[0]["employee"]["code"] == "NV001"
    assert rows[0]["score"] == 100 and rows[0]["grade"] == "good"


def test_employee_code_unique_and_update(client):
    d = make_dept(client)
    e = make_emp(client, d)
    r = client.post("/api/employees", json={"code": "NV001", "name": "Khác", "dept_id": d})
    assert r.status_code == 400 and "đã có" in r.json()["detail"]
    r = client.put(f"/api/employees/{e}", json={"code": "NV001", "name": "Nguyễn Văn An B", "dept_id": d, "joined": "2015-03-12"})
    assert r.json()["name"] == "Nguyễn Văn An B" and r.json()["joined"] == "2015-03-12"


def test_c8_leave_hides_but_keeps(client):
    d = make_dept(client)
    e = make_emp(client, d)
    client.post(f"/api/employees/{e}/leave")
    assert client.get("/api/employees").json() == []
    left = client.get("/api/employees?include_left=true").json()
    assert left[0]["active"] is False
    client.post(f"/api/employees/{e}/return")
    assert len(client.get("/api/employees").json()) == 1


def test_import_employees_overwrite_and_errors(client):
    d = make_dept(client)
    make_dept(client, "Phòng Kỹ thuật – An toàn")
    make_emp(client, d, "NV001", "Tên cũ")
    data = xlsx([
        ["Mã NV", "Họ tên", "Phòng ban", "Chức vụ", "Ngày vào làm"],
        ["NV001", "Nguyễn Văn An", "phân xưởng vận hành", "Trưởng ca", "12/03/2015"],
        ["NV002", "Lê Văn Bình", "Phòng Kỹ thuật – An toàn", "Kỹ sư", None],
        ["NV003", "Trần C", "Phân xưởng Điện", "", None],
        [None, "Không mã", "Phân xưởng Vận hành", "", None],
        ["NV004", "Ngày sai", "Phân xưởng Vận hành", "", "31/02/2020"],
        [None, None, None, None, None],
    ])
    r = client.post("/api/employees/import", files=upload(data)).json()
    assert r["added"] == 1 and r["updated"] == 1
    assert r["errors"] == [
        "Dòng 4: phòng ban “Phân xưởng Điện” không có trong danh sách",
        "Dòng 5: thiếu Mã NV",
        "Dòng 6: ngày vào làm “31/02/2020” không đúng dạng dd/mm/yyyy",
    ]
    emps = {e["code"]: e for e in client.get("/api/employees").json()}
    assert emps["NV001"]["name"] == "Nguyễn Văn An" and emps["NV001"]["joined"] == "2015-03-12"


def test_import_rejects_bad_file(client):
    r = client.post("/api/employees/import", files=upload(b"khong phai excel"))
    assert r.status_code == 400 and "Excel" in r.json()["detail"]
    r = client.post("/api/employees/import", files=upload(xlsx([["Tên", "Tuổi"], ["A", 1]])))
    assert r.status_code == 400 and "Thiếu cột" in r.json()["detail"]


def test_employee_template_downloads(client):
    r = client.get("/api/employees/template")
    assert r.status_code == 200 and r.content[:2] == b"PK"
