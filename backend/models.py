"""
SQLAlchemy ORM models for Diabetic Retinopathy Detection:
- User (users)
- AnalysisHistory (analysis_history)
- AnalysisResult (analysis_results)
"""

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db_config import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    analyses: Mapped[list["AnalysisHistory"]] = relationship(
        "AnalysisHistory",
        back_populates="user",
        cascade="all, delete-orphan",
        order_by="AnalysisHistory.id.desc()",
    )

    def to_dict(self, total_analyses: int | None = None) -> dict:
        data = {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if total_analyses is not None:
            data["total_analyses"] = total_analyses
        return data


class AnalysisHistory(Base):
    __tablename__ = "analysis_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    image_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    model_variant: Mapped[str] = mapped_column(String(50), nullable=False, default="weighted")
    predicted_grade: Mapped[int] = mapped_column(Integer, nullable=False)
    predicted_label: Mapped[str] = mapped_column(String(100), nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, nullable=False)
    confidence_tier: Mapped[str] = mapped_column(String(50), nullable=False, default="Moderate")
    eye_laterality: Mapped[str] = mapped_column(String(50), nullable=False, default="Unknown")
    dominant_quadrant: Mapped[str] = mapped_column(String(10), nullable=False, default="ST")
    shannon_entropy: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    result_json: Mapped[str] = mapped_column(Text, nullable=False)
    analysis_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False, index=True
    )

    user: Mapped["User"] = relationship("User", back_populates="analyses")
    result_detail: Mapped["AnalysisResult | None"] = relationship(
        "AnalysisResult",
        back_populates="analysis",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def to_summary_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "filename": self.image_filename,
            "image_filename": self.image_filename,
            "model_variant": self.model_variant,
            "predicted_grade": self.predicted_grade,
            "predicted_label": self.predicted_label,
            "confidence_score": self.confidence_score,
            "confidence_pct": round(self.confidence_score * 100.0, 2),
            "confidence_tier": self.confidence_tier,
            "eye_laterality": self.eye_laterality,
            "dominant_quadrant": self.dominant_quadrant,
            "shannon_entropy": self.shannon_entropy,
            "created_at": self.analysis_date.isoformat() if self.analysis_date else None,
            "analysis_date": self.analysis_date.isoformat() if self.analysis_date else None,
        }


class AnalysisResult(Base):
    __tablename__ = "analysis_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    analysis_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("analysis_history.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    grade_0_probability: Mapped[float] = mapped_column(Float, nullable=False)
    grade_1_probability: Mapped[float] = mapped_column(Float, nullable=False)
    grade_2_probability: Mapped[float] = mapped_column(Float, nullable=False)
    grade_3_probability: Mapped[float] = mapped_column(Float, nullable=False)
    grade_4_probability: Mapped[float] = mapped_column(Float, nullable=False)
    quadrant_analysis: Mapped[str | None] = mapped_column(Text, nullable=True)
    gradcam_result_path: Mapped[str | None] = mapped_column(String(500), nullable=True)

    analysis: Mapped["AnalysisHistory"] = relationship("AnalysisHistory", back_populates="result_detail")
