from datetime import date, datetime

from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, String, Table, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Dept(Base):
    """Phòng ban, phân xưởng"""
    __tablename__ = "depts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True)


class Employee(Base):
    __tablename__ = "employees"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(50), unique=True)  # Mã NV, sau này là tên đăng nhập
    name: Mapped[str] = mapped_column(String(200))
    dept_id: Mapped[int] = mapped_column(ForeignKey("depts.id"))
    title: Mapped[str] = mapped_column(String(200), default="")
    joined: Mapped[date | None] = mapped_column(Date, nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)  # False = đã nghỉ việc, vẫn giữ lịch sử
    dept: Mapped[Dept] = relationship()


class Criterion(Base):
    """Tiêu chí trừ điểm, riêng từng phòng; mã không trùng trong cùng phòng"""
    __tablename__ = "criteria"
    __table_args__ = (UniqueConstraint("dept_id", "code"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    dept_id: Mapped[int] = mapped_column(ForeignKey("depts.id"))
    code: Mapped[str] = mapped_column(String(50))
    content: Mapped[str] = mapped_column(Text)
    group: Mapped[str] = mapped_column(String(200), default="")
    points: Mapped[float] = mapped_column(Float)
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class Deduction(Base):
    """Lượt trừ điểm. Mã, nội dung, số điểm chép lại lúc trừ để sửa tiêu chí sau này không đổi lịch sử."""
    __tablename__ = "deductions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    employee_id: Mapped[int] = mapped_column(ForeignKey("employees.id"))
    dept_id: Mapped[int] = mapped_column(ForeignKey("depts.id"))
    criterion_id: Mapped[int | None] = mapped_column(ForeignKey("criteria.id"), nullable=True)
    code: Mapped[str] = mapped_column(String(50))
    content: Mapped[str] = mapped_column(Text)
    points: Mapped[float] = mapped_column(Float)
    date: Mapped[date] = mapped_column(Date)
    note: Mapped[str] = mapped_column(Text, default="")
    photo: Mapped[str | None] = mapped_column(String(300), nullable=True)
    by_name: Mapped[str] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    status: Mapped[str] = mapped_column(String(20), default="active")  # active | cancelled
    cancel_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    cancelled_by: Mapped[str | None] = mapped_column(String(200), nullable=True)
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    by_account_id: Mapped[int | None] = mapped_column(ForeignKey("accounts.id"), nullable=True)
    # Phản hồi của nhân viên (mỗi lượt một lần) và trả lời của quản lý
    fb_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    fb_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    reply: Mapped[str | None] = mapped_column(String(10), nullable=True)  # keep | cancel
    reply_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    replied_by: Mapped[str | None] = mapped_column(String(200), nullable=True)
    replied_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    employee: Mapped[Employee] = relationship()


class Setting(Base):
    __tablename__ = "settings"
    key: Mapped[str] = mapped_column(String(50), primary_key=True)
    value: Mapped[float] = mapped_column(Float)


class Group(Base):
    """Nhóm quyền: danh sách mã chức năng, ngăn cách bằng dấu phẩy"""
    __tablename__ = "groups"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    key: Mapped[str | None] = mapped_column(String(20), unique=True, nullable=True)  # admin | manager | staff (nhóm có sẵn)
    perms: Mapped[str] = mapped_column(Text, default="")


account_depts = Table(
    "account_depts", Base.metadata,
    Column("account_id", ForeignKey("accounts.id", ondelete="CASCADE"), primary_key=True),
    Column("dept_id", ForeignKey("depts.id", ondelete="CASCADE"), primary_key=True),
)


class Account(Base):
    """Tài khoản gắn với đúng một nhân viên; tên đăng nhập là Mã NV"""
    __tablename__ = "accounts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    employee_id: Mapped[int] = mapped_column(ForeignKey("employees.id"), unique=True)
    group_id: Mapped[int] = mapped_column(ForeignKey("groups.id"))
    password_hash: Mapped[str] = mapped_column(String(300))
    must_change: Mapped[bool] = mapped_column(Boolean, default=True)
    locked: Mapped[bool] = mapped_column(Boolean, default=False)  # khóa bởi quản trị viên hoặc do nghỉ việc
    fail_count: Mapped[int] = mapped_column(Integer, default=0)
    locked_until: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)  # tạm khóa do nhập sai
    last_login: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    employee: Mapped[Employee] = relationship()
    group: Mapped[Group] = relationship()
    depts: Mapped[list[Dept]] = relationship(secondary=account_depts)


class LoginSession(Base):
    __tablename__ = "sessions"
    token: Mapped[str] = mapped_column(String(100), primary_key=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    last_seen: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    account: Mapped[Account] = relationship()


class Log(Base):
    """Nhật ký thao tác: chỉ ghi thêm, không có lệnh sửa hay xóa"""
    __tablename__ = "logs"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    who: Mapped[str] = mapped_column(String(200))
    action: Mapped[str] = mapped_column(String(100))
    detail: Mapped[str] = mapped_column(Text, default="")
