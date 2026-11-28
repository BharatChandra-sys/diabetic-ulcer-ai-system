"""
Scan feedback for continuous learning.

Users say whether a result was right, what it actually was, whether a clinician
confirmed it, and whether the photo may be used to improve the model. A private
copy of the photo is kept ONLY when consent is given, and is deleted when consent
is withdrawn. Export for training happens offline (mlops/feedback/export_feedback.py).
"""
import logging
import os
import shutil
from datetime import datetime
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database import get_db
from app.models import PredictionLog, ScanFeedback, User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/feedback", tags=["feedback"])

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
UPLOAD_DIRS = [os.path.join(BACKEND_DIR, "uploads"), os.path.join("backend", "uploads")]
FEEDBACK_DIR = os.getenv("FEEDBACK_STORE_DIR", os.path.join(BACKEND_DIR, "feedback_store"))

Label = Literal["healthy", "diabetic_ulcer", "other_wound", "unsure"]


class FeedbackIn(BaseModel):
    prediction_id: int
    is_correct: Optional[bool] = None
    user_label: Optional[Label] = None
    clinician_confirmed: bool = False
    consent_to_train: bool = False
    notes: Optional[str] = None


def _to_out(fb: ScanFeedback) -> dict:
    return {
        "prediction_id": fb.prediction_id,
        "is_correct": fb.is_correct,
        "user_label": fb.user_label,
        "clinician_confirmed": fb.clinician_confirmed,
        "consent_to_train": fb.consent_to_train,
        "review_status": fb.review_status,
        "updated_at": fb.updated_at.isoformat() if fb.updated_at else None,
    }


def _find_upload(image_url: str) -> Optional[str]:
    name = os.path.basename((image_url or "").split("?")[0])
    if not name:
        return None
    for d in UPLOAD_DIRS:
        p = os.path.join(d, name)
        if os.path.isfile(p):
            return p
    return None


def _owned_prediction(db: Session, user: User, prediction_id: int) -> PredictionLog:
    pred = db.query(PredictionLog).filter(PredictionLog.id == prediction_id, PredictionLog.user_id == user.id).first()
    if not pred:
        raise HTTPException(status_code=404, detail="Scan not found")
    return pred


@router.get("/{prediction_id}")
def get_feedback(prediction_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _owned_prediction(db, user, prediction_id)
    fb = db.query(ScanFeedback).filter(ScanFeedback.prediction_id == prediction_id).first()
    return _to_out(fb) if fb else None


@router.post("")
def submit_feedback(body: FeedbackIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pred = _owned_prediction(db, user, body.prediction_id)
    fb = db.query(ScanFeedback).filter(ScanFeedback.prediction_id == pred.id).first()
    if not fb:
        fb = ScanFeedback(user_id=user.id, prediction_id=pred.id, model_prediction=pred.prediction)
        db.add(fb)

    fb.is_correct = body.is_correct
    fb.user_label = body.user_label
    fb.clinician_confirmed = body.clinician_confirmed
    fb.notes = (body.notes or "")[:1000] or None
    fb.updated_at = datetime.utcnow()

    if body.consent_to_train and not fb.training_image_path:
        src = _find_upload(pred.image_url)
        if src:
            os.makedirs(FEEDBACK_DIR, exist_ok=True)
            dst = os.path.join(FEEDBACK_DIR, f"{pred.id}{os.path.splitext(src)[1].lower() or '.jpg'}")
            shutil.copy2(src, dst)
            fb.training_image_path = dst
        else:
            logger.warning("Feedback consent given but upload for prediction %s not found", pred.id)
    elif not body.consent_to_train and fb.training_image_path:
        # consent withdrawn: delete our private copy immediately
        try:
            os.remove(fb.training_image_path)
        except OSError:
            pass
        fb.training_image_path = None
    fb.consent_to_train = body.consent_to_train

    # Clinician-confirmed labels are trusted for training; everything else waits for review.
    if body.clinician_confirmed and body.user_label in ("healthy", "diabetic_ulcer", "other_wound"):
        fb.review_status = "approved"
        fb.reviewed_label = body.user_label
    elif fb.review_status == "approved" and not body.clinician_confirmed:
        fb.review_status, fb.reviewed_label = "pending", None

    db.commit()
    db.refresh(fb)
    return _to_out(fb)
