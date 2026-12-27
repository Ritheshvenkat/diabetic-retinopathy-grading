"""
Flask REST API for Diabetic Retinopathy Detection, Grad-CAM Explainability,
Anatomical Quadrant Analysis, User Authentication, and MySQL Persistence.
"""

import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict

import cv2
import numpy as np
from flask import Flask, g, jsonify, request, send_from_directory
from flask_cors import CORS
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.utils import secure_filename

from auth import auth_bp, optional_auth, token_required
from config import (
    COLAB_RESULTS_DIR,
    DR_CLASSES,
    IDRID_DIR,
    MAX_UPLOAD_BYTES,
    OUTPUT_DIR,
    PRESERVED_BENCHMARKS,
    UPLOAD_DIR,
)
from database import (
    delete_user_prediction,
    get_user_history_summary,
    get_user_prediction,
    list_user_predictions,
    save_user_prediction,
)
from dataset_prep import audit_idrid_dataset, get_sample_test_images
from db_config import check_db_connection, init_mysql_db
from explainability import generate_clinical_explanation
from gradcam import GradCAMGenerator
from model_engine import model_engine
from preprocessing import ImageValidationError, preprocess_for_model
from quadrant_analysis import analyze_quadrants

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_BYTES
CORS(app)

app.register_blueprint(auth_bp)
init_mysql_db()


def _save_rgb_png(rgb_img: np.ndarray, dest_path: Path) -> None:
    bgr = cv2.cvtColor(rgb_img, cv2.COLOR_RGB2BGR)
    cv2.imwrite(str(dest_path), bgr)


def _run_full_pipeline(
    image_path: Path,
    display_filename: str,
    model_variant: str = "weighted",
    compare_both: bool = False,
    true_grade: int | None = None,
    user_id: int | None = None,
) -> Dict:
    """Execute Phases 2-6 on an image and persist in MySQL when authenticated."""
    tensor, resized_rgb, clahe_rgb, quality_metrics = preprocess_for_model(image_path)

    primary_pred = model_engine.predict(tensor, variant=model_variant)
    model = model_engine.get_model(model_variant)

    gradcam = GradCAMGenerator(model)
    cam_224, overlay_rgb, gradcam_stats = gradcam.generate(
        tensor,
        resized_rgb,
        target_class=primary_pred["predicted_grade"],
    )

    quadrant_data, quadrant_canvas = analyze_quadrants(cam_224, resized_rgb, overlay_rgb)
    explanation = generate_clinical_explanation(
        primary_pred, gradcam_stats, quadrant_data, quality_metrics
    )

    run_id = uuid.uuid4().hex[:12]
    orig_name = f"{run_id}_preprocessed.png"
    clahe_name = f"{run_id}_clahe.png"
    gradcam_name = f"{run_id}_gradcam.png"
    quadrant_name = f"{run_id}_quadrants.png"

    _save_rgb_png(resized_rgb, OUTPUT_DIR / orig_name)
    _save_rgb_png(clahe_rgb, OUTPUT_DIR / clahe_name)
    _save_rgb_png(overlay_rgb, OUTPUT_DIR / gradcam_name)
    _save_rgb_png(quadrant_canvas, OUTPUT_DIR / quadrant_name)

    comparison = None
    if compare_both:
        other_variant = "baseline" if model_variant == "weighted" else "weighted"
        try:
            comparison = model_engine.predict(tensor, variant=other_variant)
        except FileNotFoundError:
            comparison = None

    analysis_ts = datetime.now(timezone.utc).isoformat()
    result = {
        "run_id": run_id,
        "filename": display_filename,
        "true_grade": true_grade,
        "predicted_grade": primary_pred["predicted_grade"],
        "severity_name": primary_pred["predicted_label"],
        "confidence": primary_pred["confidence_pct"],
        "created_at": analysis_ts,
        "analysis_date": analysis_ts,
        "saved_to_db": False,
        "quality_metrics": quality_metrics,
        "prediction": primary_pred,
        "comparison_prediction": comparison,
        "gradcam": {
            "stats": gradcam_stats,
            "preprocessed_url": f"/api/files/outputs/{orig_name}",
            "clahe_url": f"/api/files/outputs/{clahe_name}",
            "overlay_url": f"/api/files/outputs/{gradcam_name}",
            "quadrant_url": f"/api/files/outputs/{quadrant_name}",
        },
        "quadrants": quadrant_data,
        "explanation": explanation,
    }

    if user_id is not None:
        try:
            record_id = save_user_prediction(user_id, result)
            result["id"] = record_id
            result["user_id"] = user_id
            result["saved_to_db"] = True
        except SQLAlchemyError as exc:
            result["db_warning"] = f"Prediction completed, but MySQL save failed: {exc}"

    return result


@app.errorhandler(413)
def handle_file_too_large(_err):
    return jsonify({"error": "Uploaded file exceeds the 20 MB limit."}), 413


@app.route("/", methods=["GET"])
def index():
    return jsonify(
        {
            "service": "DR-Explain Diabetic Retinopathy Detection API",
            "status": "ok",
            "endpoints": {
                "health": "GET /api/health",
                "auth_register": "POST /api/auth/register",
                "auth_login": "POST /api/auth/login",
                "auth_me": "GET /api/auth/me",
                "predict": "POST /api/predict",
                "predict_sample": "POST /api/predict-sample",
                "samples": "GET /api/samples",
                "benchmarks": "GET /api/benchmarks",
                "history": "GET /api/history (authenticated)",
            },
        }
    )


@app.route("/api/health", methods=["GET"])
def health():
    db_ok, db_msg = check_db_connection()
    return jsonify(
        {
            "status": "ok",
            "models": model_engine.get_status(),
            "database": {
                "connected": db_ok,
                "status": db_msg,
            },
        }
    )


@app.route("/api/benchmarks", methods=["GET"])
def benchmarks():
    """Return preserved experimental benchmarks, training histories, and IDRiD audit."""
    def _load_json(path: Path):
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
        return None

    return jsonify(
        {
            "classes": DR_CLASSES,
            "benchmarks": PRESERVED_BENCHMARKS,
            "training_histories": {
                "baseline": _load_json(COLAB_RESULTS_DIR / "baseline_training_history.json"),
                "weighted": _load_json(COLAB_RESULTS_DIR / "weighted_training_history.json"),
            },
            "dataset_audit": audit_idrid_dataset(),
        }
    )


@app.route("/api/samples", methods=["GET"])
def samples():
    """Return sample held-out IDRiD test images for quick evaluation."""
    return jsonify({"samples": get_sample_test_images(limit_per_grade=2)})


@app.route("/api/predict", methods=["POST"])
@optional_auth
def predict_upload():
    """Handle fundus image upload, validation, inference, Grad-CAM, and quadrant analysis."""
    if "image" not in request.files:
        return jsonify({"error": "No 'image' file provided in multipart request."}), 400

    file = request.files["image"]
    if not file.filename:
        return jsonify({"error": "Selected file has an empty filename."}), 400

    model_variant = request.form.get("model_variant", "weighted").strip().lower()
    if model_variant not in {"weighted", "baseline"}:
        return jsonify({"error": "model_variant must be 'weighted' or 'baseline'."}), 400

    compare_both = request.form.get("compare_both", "true").strip().lower() == "true"

    safe_name = secure_filename(file.filename) or "fundus_upload.jpg"
    upload_path = UPLOAD_DIR / f"{uuid.uuid4().hex[:10]}_{safe_name}"
    file.save(str(upload_path))

    user_id = g.current_user.id if getattr(g, "current_user", None) else None

    try:
        result = _run_full_pipeline(
            upload_path,
            display_filename=safe_name,
            model_variant=model_variant,
            compare_both=compare_both,
            user_id=user_id,
        )
        return jsonify(result), 200
    except ImageValidationError as exc:
        upload_path.unlink(missing_ok=True)
        return jsonify({"error": str(exc)}), 400
    except FileNotFoundError as exc:
        upload_path.unlink(missing_ok=True)
        return jsonify({"error": str(exc)}), 500
    except Exception as exc:
        upload_path.unlink(missing_ok=True)
        return jsonify({"error": f"Inference pipeline failed: {exc}"}), 500


@app.route("/api/predict-sample", methods=["POST"])
@optional_auth
def predict_sample():
    """Run inference on a held-out IDRiD test image by sample ID."""
    body = request.get_json(silent=True) or {}
    sample_id = str(body.get("sample_id", "")).strip()
    model_variant = str(body.get("model_variant", "weighted")).strip().lower()
    compare_both = bool(body.get("compare_both", True))

    if not sample_id:
        return jsonify({"error": "sample_id is required."}), 400
    if model_variant not in {"weighted", "baseline"}:
        return jsonify({"error": "model_variant must be 'weighted' or 'baseline'."}), 400

    sample_matches = {s["id"]: s for s in get_sample_test_images(limit_per_grade=5)}
    sample_info = sample_matches.get(sample_id)
    sample_path = IDRID_DIR / "b. Testing Set" / f"{sample_id}.jpg"

    if not sample_path.is_file():
        return jsonify({"error": f"Sample image '{sample_id}' not found."}), 404

    user_id = g.current_user.id if getattr(g, "current_user", None) else None

    try:
        result = _run_full_pipeline(
            sample_path,
            display_filename=sample_path.name,
            model_variant=model_variant,
            compare_both=compare_both,
            true_grade=sample_info["true_grade"] if sample_info else None,
            user_id=user_id,
        )
        return jsonify(result), 200
    except Exception as exc:
        return jsonify({"error": f"Sample prediction failed: {exc}"}), 500


@app.route("/api/history", methods=["GET"])
@token_required
def history_list():
    try:
        user_id = g.current_user.id
        return jsonify(
            {
                "records": list_user_predictions(user_id, limit=100),
                "summary": get_user_history_summary(user_id),
            }
        ), 200
    except SQLAlchemyError as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503


@app.route("/api/history/<int:prediction_id>", methods=["GET"])
@token_required
def history_detail(prediction_id: int):
    try:
        record = get_user_prediction(g.current_user.id, prediction_id)
    except SQLAlchemyError as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503

    if record is None:
        return jsonify({"error": "Prediction record not found or access denied."}), 404
    return jsonify(record), 200


@app.route("/api/history/<int:prediction_id>", methods=["DELETE"])
@token_required
def history_delete(prediction_id: int):
    try:
        deleted = delete_user_prediction(g.current_user.id, prediction_id)
    except SQLAlchemyError as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503

    if not deleted:
        return jsonify({"error": "Prediction record not found or access denied."}), 404
    return jsonify({"deleted": True, "id": prediction_id}), 200


@app.route("/api/files/outputs/<path:filename>", methods=["GET"])
def serve_output_file(filename: str):
    return send_from_directory(str(OUTPUT_DIR), filename)


if __name__ == "__main__":
    host = os.getenv("FLASK_HOST", "127.0.0.1")
    port = int(os.getenv("FLASK_PORT", "5000"))
    app.run(host=host, port=port, debug=False)
