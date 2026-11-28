import torch
import numpy as np
from app.services.model_loader import get_model, get_segmentation_model
from app.ml.preprocess import preprocess_image, preprocess_clinical_data
from app.ml.ulcer_area_estimator import estimate_ulcer_area
from app.explainability.gradcam import generate_gradcam_from_tensor
from app.explainability.heatmap_renderer import render_heatmap_overlay
from app.ml.ulcertrace_v2 import load_v2, predict_v2
from app.services.risk import assess
import time
import logging

logger = logging.getLogger(__name__)


def run_inference(image_url: str, age: int, bmi: float, diabetes_duration: int, infection_signs: str):
    """
    Run inference using the trained CNN model with explainability modules.
    
    Args:
        image_url: URL or path to the input image
        age: Patient age
        bmi: Patient BMI
        diabetes_duration: Years with diabetes
        infection_signs: Infection level ("none", "mild", "moderate", "severe")
    
    Returns:
        dict: Prediction results with confidence, risk assessment, and explanations
    """
    start_time = time.time()

    # Prefer the UlcerTrace v2 model (healthy / ulcer / other wound) when its checkpoint exists.
    v2_model, v2_meta = load_v2()
    if v2_model is not None:
        try:
            probs, cam = predict_v2(image_url)
        except Exception as e:
            logger.error(f"v2 model inference failed: {e}")
            raise ValueError(f"Model inference failed: {str(e)}")
        p_healthy, p_ulcer, p_wound = (float(p) for p in probs[:3])
        p_abnormal = p_ulcer + p_wound
        if p_abnormal >= v2_meta["threshold"]:
            prediction = "ulcer" if p_ulcer >= p_wound else "wound"
            confidence = p_abnormal
        else:
            prediction = "normal"
            confidence = p_healthy
        gradcam_heatmap_raw = cam.tolist()
        try:
            gradcam_overlay_base64 = render_heatmap_overlay(image_url, gradcam_heatmap_raw)
        except Exception as e:
            logger.error(f"Failed to render Grad-CAM overlay: {e}")
            gradcam_overlay_base64 = None
        return _assemble_result(
            image_url, start_time, prediction, confidence, p_abnormal, age, bmi, diabetes_duration,
            infection_signs, gradcam_heatmap_raw, gradcam_overlay_base64,
            model_version=f"v2-{v2_meta['arch']}",
            class_probabilities={"healthy": p_healthy, "diabetic_ulcer": p_ulcer, "other_wound": p_wound},
        )

    # Fallback: original binary ResNet18 model
    model = get_model()
    device = next(model.parameters()).device

    # Preprocess image
    input_tensor = None
    try:
        input_tensor = preprocess_image(image_url).to(device)
    except Exception as e:
        logger.error(f"Failed to preprocess image {image_url}: {e}")
        raise ValueError(f"Failed to preprocess image: {str(e)}")

    # Run model inference
    gradcam_heatmap_raw = None
    gradcam_overlay_base64 = None
    prediction = None
    confidence = None
    
    try:
        with torch.no_grad():
            outputs = model(input_tensor)
            class_probabilities = torch.softmax(outputs, dim=1)[0]
            
            # Get probabilities for both classes
            prob_normal = class_probabilities[0].item()
            prob_ulcer = class_probabilities[1].item()
            
            # Use confidence threshold to avoid false positives
            # Only predict "ulcer" if confidence > 65%, otherwise predict "normal"
            ULCER_CONFIDENCE_THRESHOLD = 0.65
            
            if prob_ulcer >= ULCER_CONFIDENCE_THRESHOLD:
                prediction = "ulcer"
                confidence = prob_ulcer
            else:
                # If not confident enough, predict "normal"
                prediction = "normal"
                confidence = prob_normal
        
        # Generate Grad-CAM heatmap for explainability
        try:
            gradcam_heatmap_raw = generate_gradcam_from_tensor(model, input_tensor)
            # Convert numpy array to list for JSON serialization
            gradcam_heatmap_raw = gradcam_heatmap_raw.tolist() if hasattr(gradcam_heatmap_raw, 'tolist') else gradcam_heatmap_raw
            logger.info(f"Generated GradCAM heatmap: shape {len(gradcam_heatmap_raw)}x{len(gradcam_heatmap_raw[0]) if gradcam_heatmap_raw else 0}")
            
            # Render heatmap overlay with foot region masking
            gradcam_overlay_base64 = render_heatmap_overlay(image_url, gradcam_heatmap_raw)
            logger.info(f"Rendered GradCAM overlay: {len(gradcam_overlay_base64)} chars, starts with: {gradcam_overlay_base64[:50]}")
        except Exception as e:
            logger.error(f"Failed to generate Grad-CAM: {e}", exc_info=True)
            gradcam_heatmap_raw = None
            gradcam_overlay_base64 = None
    
    except Exception as e:
        logger.error(f"Model inference failed: {e}")
        raise ValueError(f"Model inference failed: {str(e)}")
    
    return _assemble_result(
        image_url, start_time, prediction, confidence, prob_ulcer, age, bmi, diabetes_duration,
        infection_signs, gradcam_heatmap_raw, gradcam_overlay_base64, model_version="v1-resnet18",
    )


def _assemble_result(image_url, start_time, prediction, confidence, p_abnormal, age, bmi, diabetes_duration,
                     infection_signs, gradcam_heatmap_raw, gradcam_overlay_base64,
                     model_version="v1-resnet18", class_probabilities=None):
    """Shared post-processing via app.services.risk: risk score, its breakdown, severity, advice."""
    a = assess(prediction, confidence, p_abnormal, age, bmi, diabetes_duration, infection_signs)
    total = sum(a["risk_breakdown"].values()) or 1.0
    # Share of the score per factor - the real composition of the score (kept under the old keys
    # for older clients; earlier "LIME/SHAP" numbers were not derived from the model).
    shares = {k: round(v / total, 3) for k, v in a["risk_breakdown"].items() if v > 0}

    return {
        "prediction": prediction,
        "confidence": confidence,
        "risk_score": a["risk_score"],
        "risk_level": a["risk_level"],
        "severity": a["severity"],
        "affected_area": None,           # not measured by the model, so not reported
        "explanation_text": a["explanation_text"],
        "lime_explanation": "",
        "recommendations": a["recommendations"],
        "risk_breakdown": a["risk_breakdown"],
        "gradcam_heatmap": gradcam_heatmap_raw,
        "gradcam_overlay": gradcam_overlay_base64,
        "segmentation_mask": None,
        "shap_importance": shares,
        "lime_importance": shares,
        "image_url": image_url,
        "inference_time": time.time() - start_time,
        "model_version": model_version,
        "class_probabilities": class_probabilities,
    }
