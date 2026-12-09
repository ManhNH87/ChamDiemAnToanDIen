from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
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
    employee: Mapped[Employee] = relationship()


class Setting(Base):
    __tablename__ = "settings"
    key: Mapped[str] = mapped_column(String(50), primary_key=True)
    value: Mapped[float] = mapped_column(Float)
