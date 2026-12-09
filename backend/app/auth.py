"""Đăng nhập, mật khẩu, quyền"""
import hashlib
import hmac
import re
import secrets
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import logic
from app.database import get_db
from app.models import Account, Dept, Group, Log, LoginSession

COOKIE = "cdat_sid"

# Mã chức năng dùng trong nhóm quyền
PERMS = [
    ("view-all", "Xem bảng điểm toàn công ty"),
    ("view-dept", "Xem bảng điểm phòng mình phụ trách"),
    ("deduct", "Trừ điểm"),
    ("cancel-own", "Hủy lượt trừ của mình (trong tháng)"),
    ("reply", "Trả lời phản hồi"),
    ("edit-locked", "Sửa, hủy tháng đã khóa"),
    ("staff", "Quản lý nhân sự, phòng ban"),
    ("criteria", "Quản lý tiêu chí"),
    ("export", "Xuất Excel, xem thống kê"),
    ("users", "Quản lý người dùng, nhóm quyền, cài đặt"),
    ("log", "Xem nhật ký thao tác"),
    ("self", "Xem điểm của mình, gửi phản hồi"),
]
PERM_IDS = [p for p, _ in PERMS]
DEFAULT_GROUPS = [
    ("admin", "Quản trị viên", PERM_IDS),
    ("manager", "Quản lý phòng", ["view-dept", "deduct", "cancel-own", "reply", "self"]),
    ("staff", "Nhân viên", ["self"]),
]


# ---- Mật khẩu: scrypt có muối, không ai đọc lại được ----
def hash_password(pw: str) -> str:
    salt = secrets.token_bytes(16)
    h = hashlib.scrypt(pw.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"scrypt${salt.hex()}${h.hex()}"


def check_password(pw: str, stored: str) -> bool:
    try:
        _, salt, h = stored.split("$")
        got = hashlib.scrypt(pw.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=1)
        return hmac.compare_digest(got.hex(), h)
    except ValueError:
        return False


def weak_reason(pw: str) -> str | None:
    """R8: ít nhất 8 ký tự, có cả chữ và số"""
    if len(pw) < 8 or not re.search(r"[A-Za-zÀ-ỹ]", pw) or not re.search(r"\d", pw):
        return "Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số."
    return None


# ---- Nhóm quyền có sẵn ----
def ensure_groups(db: Session) -> dict[str, Group]:
    have = {g.key: g for g in db.scalars(select(Group).where(Group.key.is_not(None)))}
    for key, name, perms in DEFAULT_GROUPS:
        if key not in have:
            g = Group(key=key, name=name, perms=",".join(perms))
            db.add(g)
            have[key] = g
    db.flush()
    return have


def perms_of(group: Group) -> set[str]:
    if group.key == "admin":
        return set(PERM_IDS)
    return {p for p in group.perms.split(",") if p in PERM_IDS}


# ---- Người đang đăng nhập ----
@dataclass
class User:
    account: Account
    perms: set[str]
    dept_ids: set[int] = field(default_factory=set)  # phạm vi phòng được xem

    @property
    def name(self) -> str:
        return self.account.employee.name

    @property
    def employee_id(self) -> int:
        return self.account.employee_id

    def can(self, perm: str) -> bool:
        return perm in self.perms

    def sees_dept(self, dept_id: int) -> bool:
        return self.can("view-all") or dept_id in self.dept_ids


def scope_depts(db: Session, acc: Account, perms: set[str]) -> set[int]:
    if "view-all" in perms:
        return {d.id for d in db.scalars(select(Dept))}
    if "view-dept" in perms or "deduct" in perms or "reply" in perms:
        return {d.id for d in acc.depts}
    return set()


def write_log(db: Session, who: str, action: str, detail: str = ""):
    db.add(Log(who=who, action=action, detail=detail))


def new_session(db: Session, acc: Account) -> str:
    token = secrets.token_urlsafe(32)
    db.add(LoginSession(token=token, account_id=acc.id))
    return token


def _load(request: Request, db: Session, allow_must_change: bool) -> User:
    token = request.cookies.get(COOKIE)
    sess = db.get(LoginSession, token) if token else None
    if not sess:
        raise HTTPException(401, "Bạn chưa đăng nhập.")
    s = logic.get_settings(db)
    now = datetime.now()
    acc = sess.account
    if now - sess.last_seen > timedelta(minutes=s["idle_min"]):
        db.delete(sess)
        db.commit()
        raise HTTPException(401, f"Phiên làm việc đã hết do {int(s['idle_min'])} phút không thao tác. Hãy đăng nhập lại.")
    if acc.locked or not acc.employee.active:
        db.delete(sess)
        db.commit()
        raise HTTPException(401, "Tài khoản đã bị khóa.")
    sess.last_seen = now
    db.commit()
    if acc.must_change and not allow_must_change:
        raise HTTPException(403, "Bạn cần đổi mật khẩu trước khi dùng hệ thống.")
    perms = perms_of(acc.group)
    return User(account=acc, perms=perms, dept_ids=scope_depts(db, acc, perms))


def current_user(request: Request, db: Session = Depends(get_db)) -> User:
    return _load(request, db, allow_must_change=False)


def current_user_any(request: Request, db: Session = Depends(get_db)) -> User:
    """Cho phép cả khi chưa đổi mật khẩu lần đầu (xem mình, đổi mật khẩu, đăng xuất)"""
    return _load(request, db, allow_must_change=True)


def need(*perms: str):
    """Yêu cầu có ít nhất một trong các quyền"""
    def dep(user: User = Depends(current_user)) -> User:
        if not any(user.can(p) for p in perms):
            raise HTTPException(403, "Bạn không có quyền dùng chức năng này.")
        return user
    return dep
