"""
MySQL persistence layer (via SQLAlchemy) for user-scoped Diabetic Retinopathy
analysis history and detailed grade-wise / quadrant results.
"""

import json
from typing import Dict, List, Optional

from sqlalchemy import func, select

from config import CLASS_NAMES
from db_config import get_db_session
from models import AnalysisHistory, AnalysisResult


def save_user_prediction(user_id: int, result: Dict) -> int:
    """
    Persist a full prediction result in `analysis_history` and `analysis_results`
    for the authenticated user, returning the newly assigned analysis ID.
    """
    pred = result["prediction"]
    quad = result["quadrants"]
    probs = {int(p["grade"]): float(p["probability"]) for p in pred["class_probabilities"]}

    with get_db_session() as session:
        history_row = AnalysisHistory(
            user_id=user_id,
            image_filename=result["filename"],
            model_variant=pred["model_variant"],
            predicted_grade=int(pred["predicted_grade"]),
            predicted_label=pred["predicted_label"],
            confidence_score=float(pred["confidence_score"]),
            confidence_tier=pred["confidence_tier"],
            eye_laterality=quad["orientation"]["eye_laterality"],
            dominant_quadrant=quad["summary"]["dominant_quadrant"],
            shannon_entropy=float(quad["summary"]["shannon_entropy"]),
            result_json=json.dumps(result),
        )
        session.add(history_row)
        session.flush()

        detail_row = AnalysisResult(
            analysis_id=history_row.id,
            grade_0_probability=probs.get(0, 0.0),
            grade_1_probability=probs.get(1, 0.0),
            grade_2_probability=probs.get(2, 0.0),
            grade_3_probability=probs.get(3, 0.0),
            grade_4_probability=probs.get(4, 0.0),
            quadrant_analysis=json.dumps(quad),
            gradcam_result_path=result.get("gradcam", {}).get("overlay_url"),
        )
        session.add(detail_row)
        session.flush()
        return int(history_row.id)


def list_user_predictions(user_id: int, limit: int = 50) -> List[Dict]:
    """Return recent prediction summaries for a specific user, newest first."""
    with get_db_session() as session:
        rows = (
            session.execute(
                select(AnalysisHistory)
                .where(AnalysisHistory.user_id == user_id)
                .order_by(AnalysisHistory.id.desc())
                .limit(limit)
            )
            .scalars()
            .all()
        )
        return [row.to_summary_dict() for row in rows]


def get_user_prediction(user_id: int, prediction_id: int) -> Optional[Dict]:
    """
    Retrieve the full JSON payload for a specific analysis ID,
    enforcing strict user ownership.
    """
    with get_db_session() as session:
        row = session.execute(
            select(AnalysisHistory).where(
                AnalysisHistory.id == prediction_id,
                AnalysisHistory.user_id == user_id,
            )
        ).scalar_one_or_none()

        if row is None:
            return None

        payload = json.loads(row.result_json)
        payload["id"] = row.id
        payload["user_id"] = row.user_id
        payload["created_at"] = row.analysis_date.isoformat() if row.analysis_date else None
        payload["analysis_date"] = payload["created_at"]
        return payload


def delete_user_prediction(user_id: int, prediction_id: int) -> bool:
    """Delete an analysis record only if it belongs to the requesting user."""
    with get_db_session() as session:
        row = session.execute(
            select(AnalysisHistory).where(
                AnalysisHistory.id == prediction_id,
                AnalysisHistory.user_id == user_id,
            )
        ).scalar_one_or_none()

        if row is None:
            return False

        session.delete(row)
        return True


def get_user_history_summary(user_id: int) -> Dict:
    """Aggregate prediction counts by DR grade for an authenticated user."""
    with get_db_session() as session:
        total = session.execute(
            select(func.count(AnalysisHistory.id)).where(AnalysisHistory.user_id == user_id)
        ).scalar_one()

        rows = session.execute(
            select(AnalysisHistory.predicted_grade, func.count(AnalysisHistory.id))
            .where(AnalysisHistory.user_id == user_id)
            .group_by(AnalysisHistory.predicted_grade)
        ).all()

        latest_row = session.execute(
            select(AnalysisHistory)
            .where(AnalysisHistory.user_id == user_id)
            .order_by(AnalysisHistory.id.desc())
            .limit(1)
        ).scalar_one_or_none()

    counts = {g: 0 for g in range(5)}
    for grade, cnt in rows:
        counts[int(grade)] = int(cnt)

    return {
        "total_predictions": int(total),
        "latest_prediction": latest_row.to_summary_dict() if latest_row else None,
        "grade_counts": [
            {"grade": g, "name": CLASS_NAMES[g], "count": counts[g]}
            for g in range(5)
        ],
    }
