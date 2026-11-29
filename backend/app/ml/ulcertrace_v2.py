"""
UlcerTrace v2 classifier: healthy skin / diabetic ulcer / other wound.

Trained by mlops/kaggle/v2/train_ulcertrace_v2.py. The checkpoint (ulcertrace_v2.pt)
stores the backbone name, weights, temperature and decision threshold, so this file
must mirror the training architecture exactly (timm backbone + GeM pooling + MLP head).

Used automatically by the inference service when the checkpoint exists; otherwise
the older binary ResNet18 model is used.
"""
import logging
import os

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image, ImageOps

logger = logging.getLogger(__name__)

CLASSES = ["healthy", "diabetic_ulcer", "other_wound"]
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))


class GeM(nn.Module):
    def __init__(self, p=3.0, eps=1e-6):
        super().__init__()
        self.p = nn.Parameter(torch.ones(1) * p)
        self.eps = eps

    def forward(self, x):
        return F.adaptive_avg_pool2d(x.clamp(min=self.eps).pow(self.p), 1).pow(1.0 / self.p).flatten(1)


class UlcerTraceNet(nn.Module):
    def __init__(self, arch, n_classes=3, img_size=224):
        super().__init__()
        import timm  # imported lazily so the old model still works without timm
        self.arch = arch
        self.backbone = timm.create_model(arch, pretrained=False, num_classes=0, global_pool="")
        with torch.no_grad():
            c = self.backbone.forward_features(torch.zeros(1, 3, img_size, img_size)).shape[1]
        self.pool = GeM()
        self.head = nn.Sequential(nn.BatchNorm1d(c), nn.Dropout(0.3), nn.Linear(c, 256), nn.SiLU(),
                                  nn.Dropout(0.2), nn.Linear(256, n_classes))

    def features(self, x):
        return self.backbone.forward_features(x)

    def forward(self, x):
        return self.head(self.pool(self.features(x)))


_model = None
_meta = None
_load_failed = False


def checkpoint_path():
    return os.getenv("ULCERTRACE_V2_PATH") or os.path.join(BACKEND_DIR, "models", "ulcertrace_v2.pt")


def load_v2():
    """Returns (model, meta) or (None, None) when no usable v2 checkpoint is present."""
    global _model, _meta, _load_failed
    if _model is not None or _load_failed:
        return _model, _meta
    path = checkpoint_path()
    if not os.path.exists(path):
        _load_failed = True
        return None, None
    try:
        ck = torch.load(path, map_location="cpu")
        img = int(ck.get("img_size", 224))
        model = UlcerTraceNet(ck["arch"], n_classes=len(ck.get("classes", CLASSES)), img_size=img)
        model.load_state_dict(ck["state_dict"])
        model.eval()
        _model = model
        _meta = {
            "arch": ck["arch"],
            "classes": ck.get("classes", CLASSES),
            "temperature": float(ck.get("temperature", 1.0)),
            # The v2 training run picked 0.988 by breaking ties towards the strictest cut-off,
            # which missed ulcers. For screening we prefer catching more: default 0.5,
            # adjustable with ULCERTRACE_V2_THRESHOLD.
            "threshold": float(os.getenv("ULCERTRACE_V2_THRESHOLD", "0.5")),
            "img_size": img,
            "mean": ck.get("mean", (0.485, 0.456, 0.406)),
            "std": ck.get("std", (0.229, 0.224, 0.225)),
        }
        logger.info(f"✓ Loaded UlcerTrace v2 model ({_meta['arch']}) from {path}, threshold {_meta['threshold']:.3f}")
    except Exception as e:
        logger.error(f"Could not load UlcerTrace v2 model from {path}: {e} — falling back to the v1 model")
        _load_failed = True
    return _model, _meta


def _to_tensor(image_path, meta):
    im = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
    im = im.resize((meta["img_size"], meta["img_size"]), Image.BILINEAR)
    a = np.asarray(im, dtype=np.float32) / 255.0
    a = (a - np.array(meta["mean"], dtype=np.float32)) / np.array(meta["std"], dtype=np.float32)
    return torch.from_numpy(a.transpose(2, 0, 1)).unsqueeze(0)


def predict_v2(image_path):
    """
    Returns (probs, cam): calibrated class probabilities [healthy, ulcer, other_wound]
    and a Grad-CAM map (img_size x img_size, 0..1) for the "needs attention" classes.
    """
    model, meta = load_v2()
    x = _to_tensor(image_path, meta)

    feats = model.features(x)
    feats.retain_grad()
    logits = model.head(model.pool(feats))
    probs = torch.softmax(logits.detach() / meta["temperature"], dim=1)[0].numpy()

    # Grad-CAM towards "ulcer or wound" so the heatmap shows what looked abnormal
    model.zero_grad()
    (logits[0, 1] + logits[0, 2]).backward()
    w = feats.grad.mean(dim=(2, 3), keepdim=True)
    cam = F.relu((w * feats).sum(1, keepdim=True))
    cam = F.interpolate(cam, size=(meta["img_size"], meta["img_size"]), mode="bilinear", align_corners=False)[0, 0]
    cam = cam.detach().numpy()
    cam = cam / cam.max() if cam.max() > 0 else cam
    model.zero_grad()
    return probs, cam
