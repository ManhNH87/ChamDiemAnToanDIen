import os
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp())
os.environ["DATABASE_URL"] = "sqlite:///" + (_tmp / "test.db").as_posix()
os.environ["PHOTO_DIR"] = (_tmp / "photos").as_posix()

import pytest
from fastapi.testclient import TestClient

from app import models  # noqa: F401
from app.database import Base, engine
from app.main import app

ADMIN_CODE, ADMIN_PW = "AD01", "Abc12345"


@pytest.fixture
def anon():
    """Cơ sở dữ liệu trống, chưa đăng nhập"""
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    return TestClient(app)


@pytest.fixture
def client(anon):
    """Đã khởi tạo và đăng nhập quản trị viên AD01"""
    r = anon.post("/api/setup", json={"code": ADMIN_CODE, "name": "Quản Trị Viên", "password": ADMIN_PW})
    assert r.status_code == 200, r.text
    return anon
