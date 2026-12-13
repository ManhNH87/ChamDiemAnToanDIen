from datetime import date, datetime

from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, String, Table, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Dept(Base):
    """Phòng ban, phân xưởng"""
    __tablename__ = "depts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True)
    # Trưởng đơn vị: nhận lượt liên đới khi nhân viên trong phòng vi phạm
    head_id: Mapped[int | None] = mapped_column(ForeignKey("employees.id", use_alter=True, name="fk_depts_head_id"), nullable=True)


class Employee(Base):
    __tablename__ = "employees"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(50), unique=True)  # Mã NV, sau này là tên đăng nhập
    name: Mapped[str] = mapped_column(String(200))
    dept_id: Mapped[int] = mapped_column(ForeignKey("depts.id"))
    title: Mapped[str] = mapped_column(String(200), default="")
    joined: Mapped[date | None] = mapped_column(Date, nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)  # False = đã nghỉ việc, vẫn giữ lịch sử
    dept: Mapped[Dept] = relationship(foreign_keys=[dept_id])


class Criterion(Base):
    """Tiêu chí trừ điểm. dept_id trống = bộ chung Công ty (Phụ lục VI), có = tiêu chí riêng của phòng.
    Mã không trùng trong bộ chung, không trùng trong cùng phòng. `points` là điểm trừ ATĐ."""
    __tablename__ = "criteria"
    __table_args__ = (UniqueConstraint("dept_id", "code"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    dept_id: Mapped[int | None] = mapped_column(ForeignKey("depts.id"), nullable=True)
    code: Mapped[str] = mapped_column(String(50))
    content: Mapped[str] = mapped_column(Text)  # hành vi vi phạm
    group: Mapped[str] = mapped_column(String(200), default="")  # lĩnh vực (bộ chung) hoặc nhóm (tiêu chí riêng)
    points: Mapped[float] = mapped_column(Float)  # điểm trừ ATĐ
    htnv: Mapped[float] = mapped_column(Float, default=0)  # điểm trừ HTNV
    origin_code: Mapped[str] = mapped_column(String(50), default="")  # mã phụ lục gốc
    business: Mapped[str] = mapped_column(String(300), default="")  # nghiệp vụ
    scopes: Mapped[str] = mapped_column(String(50), default="CA_NHAN")  # CA_NHAN,DON_VI,CONG_TY
    target: Mapped[str] = mapped_column(String(200), default="")  # đối tượng áp dụng
    unit: Mapped[str] = mapped_column(String(100), default="")  # đơn vị tính
    ld_mode: Mapped[str] = mapped_column(String(20), default="NONE")  # MANDATORY | OPTIONAL | NONE
    ld_desc: Mapped[str] = mapped_column(Text, default="")
    rule: Mapped[str] = mapped_column(String(40), default="STANDARD")
    rule_desc: Mapped[str] = mapped_column(Text, default="")
    tech_note: Mapped[str] = mapped_column(Text, default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class Deduction(Base):
    """Lượt trừ điểm. Mã, nội dung, số điểm chép lại lúc trừ để sửa tiêu chí sau này không đổi lịch sử.
    `points` là điểm ATĐ, `htnv` là điểm HTNV. Lượt Tập thể không có nhân viên."""
    __tablename__ = "deductions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    kind: Mapped[str] = mapped_column(String(20), default="personal")  # personal | lead (liên đới Trưởng đơn vị) | collective
    parent_id: Mapped[int | None] = mapped_column(ForeignKey("deductions.id", name="fk_deductions_parent_id"), nullable=True)
    employee_id: Mapped[int | None] = mapped_column(ForeignKey("employees.id"), nullable=True)
    dept_id: Mapped[int] = mapped_column(ForeignKey("depts.id"))
    criterion_id: Mapped[int | None] = mapped_column(ForeignKey("criteria.id"), nullable=True)
    code: Mapped[str] = mapped_column(String(50))
    content: Mapped[str] = mapped_column(Text)
    points: Mapped[float] = mapped_column(Float)
    htnv: Mapped[float] = mapped_column(Float, default=0)
    bb_no: Mapped[str | None] = mapped_column(String(100), nullable=True)  # số biên bản (điểm tùy chỉnh)
    bb_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    cut_months: Mapped[int | None] = mapped_column(Integer, nullable=True)  # số tháng cắt HTNV sau tháng này
    kpi: Mapped[bool] = mapped_column(Boolean, default=False)  # Ghi nhận KPI Công ty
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
    employee: Mapped[Employee | None] = relationship()
    dept: Mapped[Dept] = relationship()
    parent: Mapped["Deduction | None"] = relationship(remote_side=[id])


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
