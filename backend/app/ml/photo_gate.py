"""
Photo check that runs before the ulcer model: is this upload a foot / skin-wound photo?

The ulcer model only knows "healthy / ulcer / wound", so given a selfie or a picture of a cat
it would still return one of those. This small classifier (trained by
mlops/kaggle/gate/train_photo_gate.py) rejects photos that are not of a foot or wound, and
the app asks the user to retake the photo instead of showing a meaningless result.

If the checkpoint (backend/models/photo_gate.pt) is missing, every photo is allowed through,
so the app keeps working exactly as before.
"""
import logging
import os

import numpy as np
from PIL import Image, ImageOps

logger = logging.getLogger(__name__)
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))

_model = None
_meta = None
_load_failed = False


def _path():
    return os.getenv("PHOTO_GATE_PATH") or os.path.join(BACKEND_DIR, "models", "photo_gate.pt")


def load_gate():
    global _model, _meta, _load_failed
    if _model is not None or _load_failed:
        return _model, _meta
    path = _path()
    if not os.path.exists(path):
        logger.info("Photo check model not found - all photos will be accepted")
        _load_failed = True
        return None, None
    try:
        import torch
        import timm
        ck = torch.load(path, map_location="cpu")
        model = timm.create_model(ck["arch"], pretrained=False, num_classes=2)
        model.load_state_dict(ck["state_dict"])
        model.eval()
        _model = model
        _meta = {
            "threshold": float(os.getenv("PHOTO_GATE_THRESHOLD", ck.get("threshold", 0.5))),
            "img_size": int(ck.get("img_size", 224)),
            "mean": np.array(ck.get("mean", (0.485, 0.456, 0.406)), dtype=np.float32),
            "std": np.array(ck.get("std", (0.229, 0.224, 0.225)), dtype=np.float32),
        }
        logger.info(f"✓ Loaded photo check model ({ck['arch']}), threshold {_meta['threshold']:.3f}")
    except Exception as e:
        logger.error(f"Could not load photo check model: {e} - all photos will be accepted")
        _load_failed = True
    return _model, _meta


def check_photo(image_path):
    """
    Returns (ok, score, reason).
      ok     False when the image can't be read or doesn't look like a foot / wound photo
      score  P(foot or wound) from the gate model, or None when the model isn't installed
      reason "unreadable" | "not_foot" | None
    """
    try:
        im = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
    except Exception:
        return False, None, "unreadable"
    if min(im.size) < 64:
        return False, None, "unreadable"

    model, meta = load_gate()
    if model is None:
        return True, None, None

    import torch
    s = meta["img_size"]
    a = np.asarray(im.resize((s, s), Image.BILINEAR), dtype=np.float32) / 255.0
    a = (a - meta["mean"]) / meta["std"]
    x = torch.from_numpy(a.transpose(2, 0, 1)).unsqueeze(0)
    with torch.no_grad():
        p = float(torch.softmax(model(x), dim=1)[0, 1])
    return p >= meta["threshold"], p, (None if p >= meta["threshold"] else "not_foot")
