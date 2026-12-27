"""
Database configuration and SQLAlchemy session management for MySQL.
Loads credentials from backend/.env via python-dotenv.
"""

import os
from contextlib import contextmanager
from pathlib import Path
from typing import Generator
from urllib.parse import quote_plus

import pymysql
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / ".env")


class Base(DeclarativeBase):
    """SQLAlchemy declarative base for all ORM models."""


def build_database_url() -> str:
    """Build SQLAlchemy database URL from environment variables."""
    explicit_url = os.getenv("DATABASE_URL", "").strip()
    if explicit_url:
        return explicit_url

    host = os.getenv("MYSQL_HOST", "127.0.0.1").strip()
    port = os.getenv("MYSQL_PORT", "3306").strip()
    user = os.getenv("MYSQL_USER", "root").strip()
    password = os.getenv("MYSQL_PASSWORD", "")
    database = os.getenv("MYSQL_DATABASE", "diabetic_retinopathy_db").strip()

    encoded_user = quote_plus(user)
    encoded_pw = quote_plus(password)
    return f"mysql+pymysql://{encoded_user}:{encoded_pw}@{host}:{port}/{database}?charset=utf8mb4"


DATABASE_URL = build_database_url()

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=1800,
    echo=False,
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def ensure_mysql_database_exists() -> None:
    """Create the target MySQL database if it does not already exist."""
    if not DATABASE_URL.startswith("mysql+pymysql://"):
        return

    host = os.getenv("MYSQL_HOST", "127.0.0.1").strip()
    port = int(os.getenv("MYSQL_PORT", "3306").strip())
    user = os.getenv("MYSQL_USER", "root").strip()
    password = os.getenv("MYSQL_PASSWORD", "")
    database = os.getenv("MYSQL_DATABASE", "diabetic_retinopathy_db").strip()

    conn = pymysql.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        charset="utf8mb4",
    )
    try:
        with conn.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS `{database}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
            )
        conn.commit()
    finally:
        conn.close()


def init_mysql_db() -> bool:
    """
    Ensure the database exists and create all SQLAlchemy tables.
    Returns True if MySQL is connected and initialized, False otherwise.
    """
    import models  # noqa: F401 - registers ORM models with Base.metadata

    try:
        ensure_mysql_database_exists()
        Base.metadata.create_all(bind=engine)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception as exc:
        print(f"[DB WARNING] MySQL initialization deferred: {exc}")
        return False


def check_db_connection() -> tuple[bool, str]:
    """Verify live database connectivity for health checks."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, "connected"
    except Exception as exc:
        return False, str(exc)


@contextmanager
def get_db_session() -> Generator[Session, None, None]:
    """Provide a transactional SQLAlchemy session scope."""
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
