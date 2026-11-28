"""Small JPEG data URLs for storing scan images in the database."""
import base64
import os
import io
import logging
from typing import Optional

from PIL import Image, ImageOps

logger = logging.getLogger(__name__)


def to_jpeg_data_url(src, max_side: int = 768, quality: int = 80) -> Optional[str]:
    """
    Compress an image (file path, or a base64 data URL / raw base64 string) to a JPEG
    data URL no larger than max_side pixels. Returns None if it can't be read.
    """
    if not src:
        return None
    try:
        if isinstance(src, str) and (src.startswith("data:") or len(src) > 500 and "/" not in src[:50]):
            b64 = src.split(",", 1)[1] if src.startswith("data:") else src
            im = Image.open(io.BytesIO(base64.b64decode(b64)))
        else:
            im = Image.open(src)
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((max_side, max_side))
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=quality, optimize=True)
        return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
    except Exception as e:
        logger.warning(f"Could not compress image for storage: {e}")
        return None


UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")


def photo_url_for(prediction):
    """The uploaded file if it still exists on this server, otherwise the copy stored in the DB."""
    name = os.path.basename(prediction.image_url or "")
    if name and os.path.exists(os.path.join(UPLOAD_DIR, name)):
        return prediction.image_url
    return getattr(prediction, "photo_data", None) or prediction.image_url
