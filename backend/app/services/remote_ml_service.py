"""
Remote ML Inference Service
Calls Hugging Face Spaces ML API instead of running models locally
"""
import httpx
import logging
import os
from typing import Dict, Any
from pathlib import Path
from app.services.risk import assess

logger = logging.getLogger(__name__)

# Get Hugging Face ML service URL from environment
HUGGINGFACE_ML_URL = os.getenv("HUGGINGFACE_ML_URL", "").rstrip("/")

if not HUGGINGFACE_ML_URL:
    logger.warning("⚠️  HUGGINGFACE_ML_URL not set - remote ML inference will fail")
else:
    logger.info(f"✓ Remote ML service configured: {HUGGINGFACE_ML_URL}")


async def call_remote_ml_api(image_path: str, age: int, bmi: float, 
                             diabetes_duration: int, infection_signs: str) -> Dict[str, Any]:
    """
    Call the remote Hugging Face ML service for inference.
    
    Args:
        image_path: Local path to the image file
        age: Patient age
        bmi: Patient BMI
        diabetes_duration: Years with diabetes
        infection_signs: Infection level ("none", "mild", "moderate", "severe")
    
    Returns:
        dict: ML prediction response from Hugging Face
    
    Raises:
        Exception: If the remote API call fails
    """
    
    if not HUGGINGFACE_ML_URL:
        raise Exception("HUGGINGFACE_ML_URL environment variable not set")
    
    # Prepare the image file
    try:
        with open(image_path, "rb") as f:
            image_bytes = f.read()
    except Exception as e:
        logger.error(f"Failed to read image {image_path}: {e}")
        raise Exception(f"Failed to read image: {str(e)}")
    
    # Prepare request
    url = f"{HUGGINGFACE_ML_URL}/predict-with-clinical"
    
    files = {
        "image": ("image.jpg", image_bytes, "image/jpeg")
    }
    
    # Convert infection_signs to boolean for API
    infection_bool = infection_signs.lower() not in ("none", "")
    
    data = {
        "age": age,
        "bmi": bmi,
        "diabetes_duration": diabetes_duration,
        "infection_signs": infection_bool
    }
    
    logger.info(f"Calling remote ML API: {url}")
    logger.info(f"Clinical data: age={age}, bmi={bmi}, duration={diabetes_duration}, infection={infection_signs}")
    
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, files=files, data=data)
            response.raise_for_status()
            result = response.json()
            
            logger.info(f"ML API response: {result.get('prediction')} with {result.get('confidence', 0)*100:.1f}% confidence")
            return result
    
    except httpx.TimeoutException:
        logger.error(f"Remote ML API timeout (60s) - service may be sleeping")
        raise Exception("ML service timeout - it may be waking up from sleep. Please try again in 30 seconds.")
    
    except httpx.HTTPStatusError as e:
        logger.error(f"ML API HTTP error: {e.response.status_code} - {e.response.text}")
        raise Exception(f"ML service error: {e.response.status_code}")
    
    except Exception as e:
        logger.error(f"ML API call failed: {e}")
        raise Exception(f"Failed to connect to ML service: {str(e)}")


async def run_inference_remote(image_url: str, age: int, bmi: float, 
                               diabetes_duration: int, infection_signs: str) -> Dict[str, Any]:
    """
    Run inference using remote Hugging Face ML service.
    This replaces the local PyTorch inference.
    
    Args:
        image_url: URL or path to the input image
        age: Patient age
        bmi: Patient BMI
        diabetes_duration: Years with diabetes
        infection_signs: Infection level ("none", "mild", "moderate", "severe")
    
    Returns:
        dict: Prediction results with confidence, risk assessment, and explanations
    """
    
    # Call remote ML API
    ml_result = await call_remote_ml_api(image_url, age, bmi, diabetes_duration, infection_signs)
    
    # Normalise the service's label ("healthy"/"normal"/"ulcer") and confidence
    raw = str(ml_result.get("prediction", "")).lower()
    prediction = "ulcer" if raw == "ulcer" else "normal"
    confidence = float(ml_result.get("confidence", 0.5))
    # Probability that the photo shows an ulcer, whichever class was predicted
    p_abnormal = confidence if prediction == "ulcer" else 1 - confidence

    a = assess(prediction, confidence, p_abnormal, age, bmi, diabetes_duration, infection_signs)
    total = sum(a["risk_breakdown"].values()) or 1.0
    shares = {k: round(v / total, 3) for k, v in a["risk_breakdown"].items() if v > 0}

    return {
        "prediction": prediction,
        "confidence": confidence,
        "risk_score": a["risk_score"],
        "risk_level": a["risk_level"],
        "severity": a["severity"],
        "affected_area": None,
        "explanation_text": a["explanation_text"],
        "lime_explanation": "",
        "recommendations": a["recommendations"],
        "risk_breakdown": a["risk_breakdown"],
        "gradcam_heatmap": ml_result.get("gradcam"),
        "gradcam_overlay": ml_result.get("gradcam"),
        "segmentation_mask": None,
        "shap_importance": shares,
        "lime_importance": shares,
        "image_url": image_url,
        "inference_time": 0.0,  # measured on the ML service side
        "ml_service": "remote",
        "ml_device": ml_result.get("device", "unknown"),
    }
