"""
End-to-end verification suite for:
1. New user registration
2. Duplicate email registration
3. Login with correct credentials
4. Login with incorrect credentials
5. Password validation
6. Logout
7. Accessing protected endpoints without authentication
8. Uploading & analysing an image after login (real PyTorch ResNet-18 + Grad-CAM + Quadrant)
9. Saving analysis results in database (analysis_history & analysis_results)
10. Viewing previous analysis history
11. User isolation (User B cannot access or delete User A's records)
12. Profile update & password change
"""

import io
import os
import sys
import tempfile
from pathlib import Path

from PIL import Image

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

# Use an isolated temporary database for automated test execution if MySQL password is not set
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from db_config import init_mysql_db  # noqa: E402
from app import app  # noqa: E402

init_mysql_db()


def _make_fundus_bytes() -> io.BytesIO:
    """Create a synthetic 256x256 RGB fundus-like image with an illuminated circular ROI."""
    img = Image.new("RGB", (256, 256), color=(0, 0, 0))
    pixels = img.load()
    for y in range(256):
        for x in range(256):
            dx, dy = x - 128, y - 128
            if dx * dx + dy * dy <= 105 * 105:
                pixels[x, y] = (180, 95, 55)
    # Bright optic disc region on left (OS)
    for y in range(110, 146):
        for x in range(60, 92):
            pixels[x, y] = (245, 220, 140)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf


def run_tests():
    client = app.test_client()

    # 5. Password validation
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Alice Researcher",
            "email": "alice@bmsit.in",
            "password": "weak",
            "confirm_password": "weak",
        },
    )
    assert res.status_code == 400, f"Expected 400 for weak password, got {res.status_code}"

    # 1. New user registration
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Alice Researcher",
            "email": "alice@bmsit.in",
            "password": "Password123",
            "confirm_password": "Password123",
        },
    )
    assert res.status_code == 201, f"Expected 201, got {res.status_code}: {res.get_json()}"

    # 2. Duplicate email registration
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Alice Clone",
            "email": "alice@bmsit.in",
            "password": "Password123",
            "confirm_password": "Password123",
        },
    )
    assert res.status_code == 409, f"Expected 409 for duplicate email, got {res.status_code}"

    # 4. Login with incorrect credentials
    res = client.post(
        "/api/auth/login",
        json={"email": "alice@bmsit.in", "password": "WrongPassword1"},
    )
    assert res.status_code == 401, f"Expected 401, got {res.status_code}"

    # 3. Login with correct credentials
    res = client.post(
        "/api/auth/login",
        json={"email": "alice@bmsit.in", "password": "Password123", "remember_me": True},
    )
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    alice_token = res.get_json()["token"]
    alice_headers = {"Authorization": f"Bearer {alice_token}"}

    # 7. Accessing protected endpoints without authentication
    res = client.get("/api/history")
    assert res.status_code == 401, f"Expected 401 for unauthenticated /api/history, got {res.status_code}"
    res = client.get("/api/auth/me")
    assert res.status_code == 401, f"Expected 401 for unauthenticated /api/auth/me, got {res.status_code}"

    # 8 & 9. Upload and analyse an image after login + save in DB
    img_buf = _make_fundus_bytes()
    res = client.post(
        "/api/predict",
        headers=alice_headers,
        data={
            "image": (img_buf, "test_fundus.png"),
            "model_variant": "weighted",
            "compare_both": "true",
        },
        content_type="multipart/form-data",
    )
    assert res.status_code == 200, f"Expected 200 for /api/predict, got {res.status_code}: {res.get_json()}"
    pred_data = res.get_json()
    assert pred_data["saved_to_db"] is True, "Expected prediction to be saved to DB"
    assert "predicted_grade" in pred_data
    assert "quadrants" in pred_data
    assert "gradcam" in pred_data
    analysis_id = pred_data["id"]

    # 10. Viewing previous analysis history
    res = client.get("/api/history", headers=alice_headers)
    assert res.status_code == 200
    hist = res.get_json()
    assert hist["summary"]["total_predictions"] == 1
    assert hist["records"][0]["id"] == analysis_id

    res = client.get(f"/api/history/{analysis_id}", headers=alice_headers)
    assert res.status_code == 200
    assert res.get_json()["filename"] == "test_fundus.png"

    # 11. User isolation: Register User B and verify User B cannot access User A's record
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Bob Clinician",
            "email": "bob@bmsit.in",
            "password": "Password123",
            "confirm_password": "Password123",
        },
    )
    bob_login = client.post(
        "/api/auth/login",
        json={"email": "bob@bmsit.in", "password": "Password123"},
    ).get_json()
    bob_headers = {"Authorization": f"Bearer {bob_login['token']}"}

    res = client.get("/api/history", headers=bob_headers)
    assert res.status_code == 200
    assert res.get_json()["summary"]["total_predictions"] == 0, "User B should have 0 records"

    res = client.get(f"/api/history/{analysis_id}", headers=bob_headers)
    assert res.status_code == 404, "User B must not access User A's record"

    res = client.delete(f"/api/history/{analysis_id}", headers=bob_headers)
    assert res.status_code == 404, "User B must not delete User A's record"

    # 12. Profile update & password change
    res = client.put("/api/auth/profile", headers=alice_headers, json={"full_name": "Dr. Alice R."})
    assert res.status_code == 200
    assert res.get_json()["user"]["full_name"] == "Dr. Alice R."

    res = client.put(
        "/api/auth/password",
        headers=alice_headers,
        json={
            "current_password": "Password123",
            "new_password": "NewPassword456",
            "confirm_password": "NewPassword456",
        },
    )
    assert res.status_code == 200

    # 6. Logout
    res = client.post("/api/auth/logout", headers=alice_headers)
    assert res.status_code == 200

    print("ALL 12 END-TO-END AUTH + PYTORCH + DB ISOLATION TESTS PASSED!")


if __name__ == "__main__":
    try:
        run_tests()
    finally:
        try:
            os.unlink(_tmp_db.name)
        except OSError:
            pass
