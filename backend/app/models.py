from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String, default="")   # empty for Firebase users
    firebase_uid = Column(String, unique=True, index=True, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    patients = relationship("Patient", back_populates="user")
    prediction_logs = relationship("PredictionLog", back_populates="user")
    health_metrics = relationship("HealthMetrics", back_populates="user")

class Patient(Base):
    __tablename__ = "patients"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    patient_identifier = Column(String, unique=True, index=True)
    age = Column(Integer)
    bmi = Column(Float)
    diabetes_duration = Column(Integer)
    infection_signs = Column(String, default="none")
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="patients")
    ulcer_images = relationship("UlcerImage", back_populates="patient")
    prediction_logs = relationship("PredictionLog", back_populates="patient")

class PredictionLog(Base):
    __tablename__ = "prediction_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=True)
    prediction = Column(String)
    confidence = Column(Float)
    risk_score = Column(Float, default=0.0)
    risk_level = Column(String, default="Low")
    severity = Column(String, default="None")
    explanation_text = Column(String, nullable=True)
    image_url = Column(String)
    # Compressed copies kept in the database so they survive restarts/redeploys
    # (uploaded files live on the server's temporary disk).
    photo_data = Column(Text, nullable=True)      # JPEG data URL of the photo
    heatmap_data = Column(Text, nullable=True)    # JPEG data URL of the Grad-CAM overlay
    details = Column(Text, nullable=True)         # JSON: recommendations, risk breakdown, model version
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="prediction_logs")
    patient = relationship("Patient", back_populates="prediction_logs")

class UlcerImage(Base):
    __tablename__ = "ulcer_images"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    image_url = Column(String)
    prediction = Column(String)
    confidence = Column(Float)
    ulcer_area = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    patient = relationship("Patient", back_populates="ulcer_images")

class HealthMetrics(Base):
    __tablename__ = "health_metrics"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    age = Column(Integer)
    bmi = Column(Float)
    blood_sugar = Column(Float)
    diabetes_duration = Column(Integer, nullable=True)
    risk_score = Column(Float)
    risk_level = Column(String)
    recommendations = Column(Text)  # Stored as JSON string
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="health_metrics")


class ScanFeedback(Base):
    """
    User feedback on a saved scan, used for continuous learning.
    Only rows with consent=True are ever exported for training, and only
    reviewed/doctor-confirmed labels are used as training labels.
    """
    __tablename__ = "scan_feedback"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    prediction_id = Column(Integer, ForeignKey("prediction_logs.id"), unique=True, index=True)
    model_prediction = Column(String)                  # what the model said (ulcer / normal / ...)
    is_correct = Column(Boolean, nullable=True)        # user: was the result right? (None = not sure)
    user_label = Column(String, nullable=True)         # healthy | diabetic_ulcer | other_wound | unsure
    clinician_confirmed = Column(Boolean, default=False)
    consent_to_train = Column(Boolean, default=False)
    training_image_path = Column(String, nullable=True)   # private copy, only kept when consent is given
    review_status = Column(String, default="pending")    # pending | approved | rejected
    reviewed_label = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ContactMessage(Base):
    """Messages sent from the public contact form."""
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120))
    email = Column(String(254), index=True)
    topic = Column(String(40), default="general")
    message = Column(Text)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(20), default="new")   # new | read | resolved
    created_at = Column(DateTime, default=datetime.utcnow)
