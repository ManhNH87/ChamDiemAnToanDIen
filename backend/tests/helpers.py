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
