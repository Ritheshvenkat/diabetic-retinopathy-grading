"""
Authentication, password hashing (bcrypt), JWT session tokens,
and user profile endpoints for Diabetic Retinopathy Detection.
"""

import os
import re
from datetime import datetime, timedelta, timezone
from functools import wraps

import bcrypt
import jwt
from flask import Blueprint, g, jsonify, request
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from db_config import get_db_session
from models import AnalysisHistory, User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def _jwt_secret() -> str:
    return os.getenv("JWT_SECRET_KEY", "dev-insecure-change-me")


def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


def validate_password_strength(password: str) -> str | None:
    """Return an error message if password is weak, else None."""
    if len(password) < 8:
        return "Password must be at least 8 characters long."
    if not re.search(r"[A-Z]", password):
        return "Password must include at least one uppercase letter."
    if not re.search(r"[a-z]", password):
        return "Password must include at least one lowercase letter."
    if not re.search(r"\d", password):
        return "Password must include at least one number."
    return None


def create_access_token(user_id: int, email: str, remember_me: bool = False) -> tuple[str, datetime]:
    now = datetime.now(timezone.utc)
    if remember_me:
        days = int(os.getenv("JWT_REMEMBER_DAYS", "7"))
        exp = now + timedelta(days=days)
    else:
        hours = int(os.getenv("JWT_EXPIRY_HOURS", "24"))
        exp = now + timedelta(hours=hours)

    payload = {
        "sub": str(user_id),
        "email": email,
        "iat": now,
        "exp": exp,
    }
    token = jwt.encode(payload, _jwt_secret(), algorithm="HS256")
    return token, exp


def _extract_bearer_token() -> str | None:
    auth_header = request.headers.get("Authorization", "").strip()
    if not auth_header:
        return None
    parts = auth_header.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    return parts[1].strip() or None


def _decode_user_from_token(token: str) -> User | None:
    payload = jwt.decode(token, _jwt_secret(), algorithms=["HS256"])
    user_id = int(payload["sub"])
    with get_db_session() as session:
        user = session.get(User, user_id)
        if user is not None:
            session.expunge(user)
        return user


def token_required(fn):
    """Middleware decorator requiring a valid Bearer JWT."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({"error": "Authentication required. Please sign in."}), 401
        try:
            user = _decode_user_from_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please sign in again."}), 401
        except (jwt.InvalidTokenError, ValueError, KeyError):
            return jsonify({"error": "Invalid authentication token."}), 401
        except SQLAlchemyError as exc:
            return jsonify({"error": f"Database unavailable: {exc}"}), 503

        if user is None:
            return jsonify({"error": "User account not found."}), 401

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def optional_auth(fn):
    """Attach g.current_user if a valid Bearer JWT is supplied; otherwise None."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            g.current_user = None
            return fn(*args, **kwargs)
        try:
            user = _decode_user_from_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please sign in again."}), 401
        except (jwt.InvalidTokenError, ValueError, KeyError):
            return jsonify({"error": "Invalid authentication token."}), 401
        except SQLAlchemyError:
            user = None

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


@auth_bp.route("/register", methods=["POST"])
def register():
    body = request.get_json(silent=True) or {}
    full_name = str(body.get("full_name", "")).strip()
    email = str(body.get("email", "")).strip().lower()
    password = str(body.get("password", ""))
    confirm_password = str(body.get("confirm_password", ""))

    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Please enter a valid email address."}), 400

    strength_error = validate_password_strength(password)
    if strength_error:
        return jsonify({"error": strength_error}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    try:
        with get_db_session() as session:
            existing = session.execute(select(User).where(User.email == email)).scalar_one_or_none()
            if existing is not None:
                return jsonify({"error": "An account with this email already exists."}), 409

            user = User(
                full_name=full_name,
                email=email,
                password_hash=hash_password(password),
            )
            session.add(user)
            session.flush()
            user_data = user.to_dict(total_analyses=0)

        return jsonify({"message": "Account created successfully.", "user": user_data}), 201
    except IntegrityError:
        return jsonify({"error": "An account with this email already exists."}), 409
    except SQLAlchemyError as exc:
        return jsonify({"error": f"Database error during registration: {exc}"}), 503


@auth_bp.route("/login", methods=["POST"])
def login():
    body = request.get_json(silent=True) or {}
    email = str(body.get("email", "")).strip().lower()
    password = str(body.get("password", ""))
    remember_me = bool(body.get("remember_me", False))

    if not EMAIL_REGEX.match(email) or not password:
        return jsonify({"error": "Valid email and password are required."}), 400

    try:
        with get_db_session() as session:
            user = session.execute(select(User).where(User.email == email)).scalar_one_or_none()
            if user is None or not verify_password(password, user.password_hash):
                return jsonify({"error": "Invalid email or password."}), 401

            total_analyses = session.execute(
                select(func.count(AnalysisHistory.id)).where(AnalysisHistory.user_id == user.id)
            ).scalar_one()

            token, exp = create_access_token(user.id, user.email, remember_me=remember_me)
            user_data = user.to_dict(total_analyses=int(total_analyses))

        return jsonify(
            {
                "token": token,
                "expires_at": exp.isoformat(),
                "user": user_data,
            }
        ), 200
    except SQLAlchemyError as exc:
        return jsonify({"error": f"Database error during login: {exc}"}), 503


@auth_bp.route("/logout", methods=["POST"])
def logout():
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route("/me", methods=["GET"])
@token_required
def me():
    try:
        with get_db_session() as session:
            user = session.get(User, g.current_user.id)
            if user is None:
                return jsonify({"error": "User not found."}), 404
            total_analyses = session.execute(
                select(func.count(AnalysisHistory.id)).where(AnalysisHistory.user_id == user.id)
            ).scalar_one()
            return jsonify({"user": user.to_dict(total_analyses=int(total_analyses))}), 200
    except SQLAlchemyError as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503


@auth_bp.route("/profile", methods=["PUT"])
@token_required
def update_profile():
    body = request.get_json(silent=True) or {}
    full_name = str(body.get("full_name", "")).strip()
    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400

    try:
        with get_db_session() as session:
            user = session.get(User, g.current_user.id)
            if user is None:
                return jsonify({"error": "User not found."}), 404
            user.full_name = full_name
            session.flush()
            total_analyses = session.execute(
                select(func.count(AnalysisHistory.id)).where(AnalysisHistory.user_id == user.id)
            ).scalar_one()
            return jsonify(
                {
                    "message": "Profile updated successfully.",
                    "user": user.to_dict(total_analyses=int(total_analyses)),
                }
            ), 200
    except SQLAlchemyError as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503


@auth_bp.route("/password", methods=["PUT"])
@token_required
def change_password():
    body = request.get_json(silent=True) or {}
    current_password = str(body.get("current_password", ""))
    new_password = str(body.get("new_password", ""))
    confirm_password = str(body.get("confirm_password", ""))

    if not current_password:
        return jsonify({"error": "Current password is required."}), 400

    strength_error = validate_password_strength(new_password)
    if strength_error:
        return jsonify({"error": strength_error}), 400
    if new_password != confirm_password:
        return jsonify({"error": "New passwords do not match."}), 400

    try:
        with get_db_session() as session:
            user = session.get(User, g.current_user.id)
            if user is None:
                return jsonify({"error": "User not found."}), 404
            if not verify_password(current_password, user.password_hash):
                return jsonify({"error": "Current password is incorrect."}), 401
            user.password_hash = hash_password(new_password)
        return jsonify({"message": "Password changed successfully."}), 200
    except SQLAlchemyError as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503
