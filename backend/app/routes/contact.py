"""Public contact form: messages are stored in the contact_messages table."""
import logging
import time
from collections import deque
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.auth.dependencies import optional_auth
from app.database import get_db
from app.models import ContactMessage, User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/contact", tags=["contact"])

# Simple in-memory limit: 5 messages per IP per 10 minutes (stops casual spam).
_recent: dict[str, deque] = {}
LIMIT, WINDOW = 5, 600


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    topic: Literal["general", "support", "privacy", "data_deletion", "clinical", "feedback"] = "general"
    message: str = Field(min_length=10, max_length=4000)
    website: Optional[str] = None   # honeypot: real users leave this empty


@router.post("")
def send_contact_message(
    body: ContactIn,
    request: Request,
    user: Optional[User] = Depends(optional_auth),
    db: Session = Depends(get_db),
):
    if body.website:        # filled by bots only; pretend success
        return {"ok": True}

    ip = request.client.host if request.client else "unknown"
    now = time.time()
    q = _recent.setdefault(ip, deque())
    while q and now - q[0] > WINDOW:
        q.popleft()
    if len(q) >= LIMIT:
        raise HTTPException(status_code=429, detail="Too many messages. Please try again in a few minutes.")
    q.append(now)

    msg = ContactMessage(
        name=body.name.strip(),
        email=str(body.email),
        topic=body.topic,
        message=body.message.strip(),
        user_id=user.id if user else None,
    )
    db.add(msg)
    db.commit()
    logger.info("Contact message %s received (topic=%s)", msg.id, body.topic)
    return {"ok": True, "id": msg.id}
