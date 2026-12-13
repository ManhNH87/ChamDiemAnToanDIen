"""Bộ tiêu chí chung Công ty (Phụ lục VI): đọc file JSON chuẩn hóa hoặc Excel cùng các cột, kiểm tra từng dòng (R13)"""
import json

from app import logic

SCOPES = ("CA_NHAN", "DON_VI", "CONG_TY")
SCOPE_VI = {"canhan": "CA_NHAN", "donvi": "DON_VI", "congty": "CONG_TY"}
LD_MODES = ("MANDATORY", "OPTIONAL", "NONE")
LD_VI = {"batbuoc": "MANDATORY", "goiy": "OPTIONAL", "tuychon": "OPTIONAL", "khong": "NONE", "": "NONE"}
RULES = ("STANDARD", "PROGRESSIVE_STEP_1", "PROGRESSIVE_STEP_2", "PROGRESSIVE_STEP_3", "SUSPEND_HTNV_3_6_MONTHS",
         "CUSTOM_SCORE_10_100")

# Tên cột Excel: khóa JSON hoặc tên tiếng Việt
COLUMNS = {
    "ma_tieu_chi": ["ma_tieu_chi", "Mã tiêu chí"],
    "ma_phu_luc_goc": ["ma_phu_luc_goc", "Mã phụ lục gốc"],
    "nhom_linh_vuc": ["nhom_linh_vuc", "Lĩnh vực"],
    "nhom_nghiep_vu": ["nhom_nghiep_vu", "Nghiệp vụ"],
    "pham_vi_ap_dung": ["pham_vi_ap_dung", "Phạm vi áp dụng"],
    "doi_tuong_ap_dung": ["doi_tuong_ap_dung", "Đối tượng áp dụng"],
    "hanh_vi_vi_pham": ["hanh_vi_vi_pham", "Hành vi vi phạm"],
    "don_vi_tinh": ["don_vi_tinh", "Đơn vị tính"],
    "diem_tru_atd": ["diem_tru_atd", "Điểm trừ ATĐ"],
    "diem_tru_htnv": ["diem_tru_htnv", "Điểm trừ HTNV"],
    "lien_doi": ["muc_do_lien_doi", "Mức liên đới"],
    "lien_doi_mo_ta": ["mo_ta_lien_doi", "Mô tả liên đới"],
    "xu_ly": ["xu_ly_dac_biet", "Xử lý đặc biệt"],
    "xu_ly_mo_ta": ["mo_ta_xu_ly", "Mô tả xử lý đặc biệt"],
    "ghi_chu": ["ghi_chu_ky_thuat", "Ghi chú"],
}
REQUIRED = ("ma_tieu_chi", "hanh_vi_vi_pham", "diem_tru_atd", "diem_tru_htnv")
TEMPLATE_HEADERS = [v[1] for v in COLUMNS.values()]


class CatalogError(Exception):
    pass


def _text(v) -> str:
    return "" if v is None else str(v).strip()


def _scopes(v) -> list[str] | None:
    items = v if isinstance(v, list) else [x for x in _text(v).replace(";", ",").split(",")]
    out = []
    for x in items:
        t = _text(x)
        if not t:
            continue
        code = t.upper() if t.upper() in SCOPES else SCOPE_VI.get(logic.norm(t))
        if not code:
            return None
        if code not in out:
            out.append(code)
    return out or None


def _points(v) -> float | None:
    if v is None or (isinstance(v, str) and not v.strip()):
        return 0.0  # ô trống tính là 0
    n = logic.parse_number(v)
    return None if n is None or n < 0 else n


def _mode(v) -> str | None:
    t = _text(v)
    return t.upper() if t.upper() in LD_MODES else LD_VI.get(logic.norm(t))


def check(line: int, raw: dict) -> tuple[dict | None, str | None]:
    """Một dòng thành dữ liệu tiêu chí, hoặc lý do bỏ qua"""
    code, content = _text(raw.get("ma_tieu_chi")), _text(raw.get("hanh_vi_vi_pham"))
    if not code:
        return None, f"Dòng {line}: thiếu mã tiêu chí"
    if not content:
        return None, f"Dòng {line} ({code}): thiếu hành vi vi phạm"
    atd, htnv = _points(raw.get("diem_tru_atd")), _points(raw.get("diem_tru_htnv"))
    if atd is None or htnv is None:
        return None, f"Dòng {line} ({code}): điểm trừ phải là số không âm"
    if atd == 0 and htnv == 0:
        return None, f"Dòng {line} ({code}): cả hai điểm trừ đều bằng 0"
    scopes = _scopes(raw.get("pham_vi_ap_dung") or "CA_NHAN")
    if not scopes:
        return None, f"Dòng {line} ({code}): phạm vi áp dụng “{_text(raw.get('pham_vi_ap_dung'))}” không đúng (CA_NHAN, DON_VI, CONG_TY)"
    mode = _mode(raw.get("lien_doi"))
    if not mode:
        return None, f"Dòng {line} ({code}): mức liên đới “{_text(raw.get('lien_doi'))}” không đúng (MANDATORY, OPTIONAL, NONE)"
    rule = _text(raw.get("xu_ly")).upper() or "STANDARD"
    if rule not in RULES:
        return None, f"Dòng {line} ({code}): mã xử lý đặc biệt “{_text(raw.get('xu_ly'))}” không đúng"
    return {
        "code": code, "content": content, "points": logic.r1(atd), "htnv": logic.r1(htnv), "scopes": ",".join(scopes),
        "origin_code": _text(raw.get("ma_phu_luc_goc")), "group": _text(raw.get("nhom_linh_vuc")),
        "business": _text(raw.get("nhom_nghiep_vu")), "target": _text(raw.get("doi_tuong_ap_dung")),
        "unit": _text(raw.get("don_vi_tinh")), "ld_mode": mode, "ld_desc": _text(raw.get("lien_doi_mo_ta")),
        "rule": rule, "rule_desc": _text(raw.get("xu_ly_mo_ta")), "tech_note": _text(raw.get("ghi_chu")),
    }, None


def read(data: bytes, filename: str) -> list[tuple[int, dict]]:
    """Trả về các dòng dạng (số thứ tự, dữ liệu thô theo khóa của COLUMNS)"""
    if filename.lower().endswith(".json"):
        try:
            doc = json.loads(data.decode("utf-8-sig"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise CatalogError("Không đọc được file JSON.") from exc
        items = doc.get("data") if isinstance(doc, dict) else doc
        if not isinstance(items, list):
            raise CatalogError("File JSON không có danh sách tiêu chí (khóa “data”).")
        out = []
        for i, it in enumerate(items, start=1):
            if not isinstance(it, dict):
                out.append((i, {}))
                continue
            ld = it.get("muc_do_lien_doi") if isinstance(it.get("muc_do_lien_doi"), dict) else {"mode": it.get("muc_do_lien_doi")}
            xl = it.get("xu_ly_dac_biet") if isinstance(it.get("xu_ly_dac_biet"), dict) else {"rule_code": it.get("xu_ly_dac_biet")}
            row = {k: it.get(k) for k in COLUMNS if k in it}
            row.update({"lien_doi": ld.get("mode"), "lien_doi_mo_ta": ld.get("mo_ta"), "xu_ly": xl.get("rule_code"),
                        "xu_ly_mo_ta": xl.get("mo_ta"), "ghi_chu": it.get("ghi_chu_ky_thuat")})
            out.append((i, row))
        return out
    try:
        return logic.read_rows(data, COLUMNS, optional=tuple(k for k in COLUMNS if k not in REQUIRED))
    except logic.ExcelError as exc:
        raise CatalogError(str(exc)) from exc
