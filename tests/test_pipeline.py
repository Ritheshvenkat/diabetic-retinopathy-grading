"""
Phase 9: Automated end-to-end integration tests for the
Diabetic Retinopathy backend pipeline and Flask API.
"""

import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app import app  # noqa: E402
from config import CLASS_NAMES, IDRID_DIR  # noqa: E402


def _make_png_bytes(width: int, height: int, fill_rgb=(120, 60, 40)) -> bytes:
    """Create an in-memory PNG image matching webcam canvas.toBlob output."""
    arr = np.zeros((height, width, 3), dtype=np.uint8)
    arr[:, :] = fill_rgb
    buf = io.BytesIO()
    Image.fromarray(arr, mode="RGB").save(buf, format="PNG")
    return buf.getvalue()


def run_tests() -> None:
    client = app.test_client()

    # 1. Root & Health check
    root_resp = client.get("/")
    assert root_resp.status_code == 200
    assert root_resp.get_json()["status"] == "ok"

    resp = client.get("/api/health")
    assert resp.status_code == 200, f"Health check failed: {resp.data}"
    health = resp.get_json()
    assert health["status"] == "ok"
    assert health["models"]["weighted_available"] is True
    assert health["models"]["baseline_available"] is True
    print("[PASS] / and /api/health")

    # 2. Benchmarks & dataset audit
    resp = client.get("/api/benchmarks")
    assert resp.status_code == 200
    bdata = resp.get_json()
    assert len(bdata["classes"]) == 5
    assert bdata["benchmarks"]["test_comparison"]["weighted"]["accuracy_pct"] == 54.37
    assert bdata["benchmarks"]["test_comparison"]["weighted"]["qwk"] == 0.6734
    print("[PASS] /api/benchmarks")

    # 3. Samples endpoint
    resp = client.get("/api/samples")
    assert resp.status_code == 200
    samples = resp.get_json()["samples"]
    assert len(samples) > 0
    print(f"[PASS] /api/samples ({len(samples)} samples)")

    # 4. Upload prediction workflow using a real IDRiD test image
    test_img_path = IDRID_DIR / "b. Testing Set" / f"{samples[0]['id']}.jpg"
    assert test_img_path.is_file(), f"Missing sample file: {test_img_path}"

    with open(test_img_path, "rb") as f:
        resp = client.post(
            "/api/predict",
            data={
                "image": (io.BytesIO(f.read()), test_img_path.name),
                "model_variant": "weighted",
                "compare_both": "true",
            },
            content_type="multipart/form-data",
        )
    assert resp.status_code == 200, f"Upload predict failed: {resp.data}"
    pred_data = resp.get_json()
    assert 0 <= pred_data["predicted_grade"] <= 4
    assert pred_data["severity_name"] == CLASS_NAMES[pred_data["predicted_grade"]]
    assert pred_data["confidence"] == pred_data["prediction"]["confidence_pct"]
    probs = pred_data["prediction"]["class_probabilities"]
    assert len(probs) == 5
    assert [p["name"] for p in probs] == CLASS_NAMES
    prob_sum = sum(p["percentage"] for p in probs)
    assert 99.8 <= prob_sum <= 100.2, f"Probability sum mismatch: {prob_sum}"
    assert pred_data["comparison_prediction"] is not None
    assert pred_data["quadrants"]["orientation"]["laterality_code"] in {"OS", "OD"}
    quad_sum = sum(
        pred_data["quadrants"]["energies"][k]["percentage"]
        for k in ("ST", "SN", "IT", "IN")
    )
    assert 99.5 <= quad_sum <= 100.5, f"Quadrant sum mismatch: {quad_sum}"
    print(
        f"[PASS] /api/predict (IDRiD upload) -> Grade {pred_data['predicted_grade']} "
        f"({pred_data['severity_name']}, {pred_data['confidence']}%), "
        f"ProbSum={prob_sum:.2f}%, {pred_data['quadrants']['orientation']['eye_laterality']}"
    )

    # 5. Simulated webcam PNG capture upload
    webcam_png = _make_png_bytes(640, 480, fill_rgb=(135, 65, 45))
    cam_resp = client.post(
        "/api/predict",
        data={
            "image": (io.BytesIO(webcam_png), "webcam_capture_test.png"),
            "model_variant": "weighted",
            "compare_both": "false",
        },
        content_type="multipart/form-data",
    )
    assert cam_resp.status_code == 200, f"Webcam PNG predict failed: {cam_resp.data}"
    cam_data = cam_resp.get_json()
    cam_prob_sum = sum(p["percentage"] for p in cam_data["prediction"]["class_probabilities"])
    assert 99.8 <= cam_prob_sum <= 100.2
    assert client.delete(f"/api/history/{cam_data['id']}").status_code == 200
    print("[PASS] /api/predict (simulated webcam PNG capture)")

    # 6. Output image serving
    for url_key in ("preprocessed_url", "clahe_url", "overlay_url", "quadrant_url"):
        img_resp = client.get(pred_data["gradcam"][url_key])
        assert img_resp.status_code == 200, f"Failed serving {url_key}"
    print("[PASS] Output image serving (preprocessed, CLAHE, Grad-CAM, Quadrants)")

    # 7. History persistence & cleanup
    hist_id = pred_data["id"]
    hist_resp = client.get(f"/api/history/{hist_id}")
    assert hist_resp.status_code == 200
    del_resp = client.delete(f"/api/history/{hist_id}")
    assert del_resp.status_code == 200
    print("[PASS] /api/history persistence & deletion")

    # 8. Missing image & invalid image error handling
    missing_resp = client.post("/api/predict", data={}, content_type="multipart/form-data")
    assert missing_resp.status_code == 400
    empty_name_resp = client.post(
        "/api/predict",
        data={"image": (io.BytesIO(b"123"), "")},
        content_type="multipart/form-data",
    )
    assert empty_name_resp.status_code == 400
    bad_ext_resp = client.post(
        "/api/predict",
        data={"image": (io.BytesIO(b"not an image"), "bad.txt")},
        content_type="multipart/form-data",
    )
    assert bad_ext_resp.status_code == 400
    corrupt_jpg_resp = client.post(
        "/api/predict",
        data={"image": (io.BytesIO(b"not a valid jpg"), "corrupt.jpg")},
        content_type="multipart/form-data",
    )
    assert corrupt_jpg_resp.status_code == 400
    blank_png = _make_png_bytes(224, 224, fill_rgb=(0, 0, 0))
    blank_resp = client.post(
        "/api/predict",
        data={"image": (io.BytesIO(blank_png), "blank.png")},
        content_type="multipart/form-data",
    )
    assert blank_resp.status_code == 400
    print("[PASS] Missing & invalid image error handling (400 on missing/empty/txt/corrupt/blank)")


if __name__ == "__main__":
    run_tests()
