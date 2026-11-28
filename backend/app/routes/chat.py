"""
Care assistant: rule-based foot-care guidance.

Matching uses whole words (so "pain" doesn't match "ai"), every suggestion offered
is a question this assistant can answer, and the wording stays conservative:
general guidance only, never a diagnosis.
"""
import re
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth.dependencies import optional_auth
from app.database import get_db
from app.models import User

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatMessageRequest(BaseModel):
    message: str
    context: Optional[dict] = None


class ChatMessageResponse(BaseModel):
    response: str
    suggestions: Optional[list[str]] = None


# Suggestions are phrased so they match one of the topics below.
S_DOCTOR = "When should I see a doctor?"
S_WARNING = "What are the warning signs of infection?"
S_CARE = "How do I check my feet every day?"
S_SHOES = "What shoes should I wear?"
S_RESULT = "What do the risk levels mean?"
S_PHOTO = "How do I take a good scan photo?"
S_HEATMAP = "What does the heatmap show?"
S_SUGAR = "How does blood sugar affect healing?"
S_TREAT = "How are foot ulcers treated?"
S_AI = "How accurate is the AI?"

RESULT_LEVELS = (
    "UlcerTrace gives each scan one of four levels:\n\n"
    "• Low: no wound found, or only minor signs. Keep checking your feet daily.\n"
    "• Moderate: some signs that need attention. Book a check-up with your doctor or foot-care team.\n"
    "• High: signs that need prompt attention. Contact your doctor within 1–2 days.\n"
    "• Very high: signs that need urgent care. Contact your doctor today.\n\n"
    "The level combines what the photo shows with the health details you entered. "
    "It is a screening result, not a diagnosis."
)

TOPICS = [
    # (pattern, response, suggestions) — first match wins, most urgent first
    (r"\b(emergency|urgent|severe pain|bleeding|fever|chills|gangrene|black(ened)?|red streaks?)\b",
     "⚠️ This could need urgent care. If you have a fever, spreading redness or red streaks, a wound that "
     "smells or is turning black, heavy bleeding, or severe pain, contact your doctor now or go to the "
     "nearest emergency department. Call your local emergency number if you feel very unwell.\n\n"
     "This assistant gives general information only and can't assess an emergency.",
     [S_WARNING, S_DOCTOR]),
    (r"\b(warning signs?|infection|infected|pus|swollen|swelling|smells?)\b",
     "Warning signs that a foot wound may be infected or getting worse:\n\n"
     "• Redness, warmth or swelling spreading around the wound\n"
     "• Pus or fluid, or a bad smell\n"
     "• New or increasing pain (people with nerve damage may feel little pain)\n"
     "• Fever or feeling unwell\n"
     "• Skin turning dark or black\n\n"
     "If you notice any of these, contact your doctor or foot-care team the same day.",
     [S_DOCTOR, S_TREAT]),
    (r"\b(pain|painful|hurts?|hurting|aches?|aching|sore spot)\b",
     "Foot pain with diabetes is worth checking. Look closely at the area (or scan it in the app) for a cut, "
     "blister, redness or swelling.\n\n"
     "• If you see a wound, redness or swelling, or the pain is getting worse, contact your doctor\n"
     "• Severe pain, fever or spreading redness needs care today\n"
     "• Nerve damage can hide pain, so check your feet daily even when nothing hurts",
     [S_WARNING, S_PHOTO]),
    (r"\b(doctor|nurse|clinic|clinician|podiatrist|appointment|see a|seek help)\b",
     "See a doctor or foot-care team:\n\n"
     "• Today: any warning sign of infection (spreading redness, swelling, pus, smell, fever) or a wound "
     "that is getting worse\n"
     "• Within a few days: any new cut, blister, sore or crack that hasn't clearly improved\n"
     "• Soon: changes in skin colour, new numbness or tingling, or a scan result of Moderate or higher\n"
     "• Every year: a routine diabetic foot check, even when your feet look fine",
     [S_WARNING, S_RESULT]),
    (r"\b(heat ?map|highlight(ed|s)?|colou?rs?|where the ai looked)\b",
     "The heatmap shows which parts of the photo influenced the AI most: warmer colours (yellow, red) mark "
     "the areas it focused on. It helps you see what it looked at, but it is not a measurement of the "
     "wound's size or depth.",
     [S_RESULT, S_AI]),
    (r"\b(results?|risk|levels?|score|mean|means|meaning)\b",
     RESULT_LEVELS,
     [S_DOCTOR, S_HEATMAP]),
    (r"\b(photo|picture|camera|image|scan photo|take a good)\b",
     "For a clear scan photo:\n\n"
     "• Use bright, even light — daylight works best, avoid harsh shadows\n"
     "• Hold the phone 15–20 cm away and fill the frame with the area\n"
     "• Tap to focus and hold steady\n"
     "• Make sure the skin is clean and dry, with no dressing or cream\n"
     "• If it's hard to reach, ask someone to help or use a mirror",
     [S_RESULT, S_CARE]),
    (r"\b(shoes?|footwear|socks?|barefoot|insoles?)\b",
     "Footwear tips:\n\n"
     "• Wear well-fitting shoes with room for your toes; avoid tight or pointed shoes\n"
     "• Check inside shoes for stones or rough seams before putting them on\n"
     "• Wear clean, seamless socks and change them daily\n"
     "• Never walk barefoot, even at home\n"
     "• Break in new shoes slowly and check your feet afterwards",
     [S_CARE, S_DOCTOR]),
    (r"\b(care|daily|every day|check my feet|inspect|routine|wash|moisturi[sz]e|nails?|toenails?)\b",
     "A daily foot check takes 2 minutes:\n\n"
     "• Look at the tops, soles, heels and between the toes (use a mirror or ask for help)\n"
     "• Look for cuts, blisters, redness, swelling, calluses or colour changes\n"
     "• Wash in lukewarm water (test it with your elbow) and dry well between the toes\n"
     "• Moisturise dry skin, but not between the toes\n"
     "• Trim nails straight across; see a podiatrist for thick or ingrown nails",
     [S_SHOES, S_WARNING]),
    (r"\b(sugar|glucose|a1c|hba1c|insulin)\b",
     "High blood sugar slows wound healing and makes infections more likely. Keeping your sugar in the "
     "range your care team recommends helps wounds heal and lowers the chance of new ulcers. "
     "The Health check page estimates your risk from your blood sugar and other numbers.",
     [S_TREAT, S_CARE]),
    (r"\b(treat|treated|treatment|heal|healing|dressings?|bandage|cream|antibiotics?)\b",
     "Foot ulcers are treated by a clinician, usually with:\n\n"
     "• Cleaning and dressing the wound\n"
     "• Taking pressure off the area (special shoes, boots or rest)\n"
     "• Treating any infection\n"
     "• Improving blood sugar control and blood flow\n\n"
     "Don't treat an ulcer on your own — show it to your doctor or foot-care team.",
     [S_DOCTOR, S_SUGAR]),
    (r"\b(ulcers?|wounds?|sores?|blisters?|cuts?|signs?|symptoms?)\b",
     "A diabetic foot ulcer is an open sore, often on the sole, heel or toes. It usually starts small and can "
     "go unnoticed because of reduced feeling in the feet.\n\n"
     "Common causes: nerve damage, poor circulation, pressure from shoes, and small injuries.\n\n"
     "Show any new sore, blister or crack that isn't clearly healing within a few days to your doctor.",
     [S_WARNING, S_DOCTOR]),
    (r"\b(ai|accurate|accuracy|reliable|how does (this|it|the app) work|what is this|privacy|my data)\b",
     "UlcerTrace's AI looks at your photo and estimates whether it shows signs of an ulcer or wound, then "
     "combines that with your health details into a risk level.\n\n"
     "It is a screening aid trained on public photo collections. It can miss ulcers or flag harmless marks, "
     "especially in poor lighting, so always confirm anything concerning with a clinician. "
     "Your scans are saved to your own account.",
     [S_PHOTO, S_RESULT]),
]
TOPICS = [(re.compile(p, re.IGNORECASE), r, s) for p, r, s in TOPICS]

DEFAULT = ChatMessageResponse(
    response="I can help with diabetic foot care: daily checks, footwear, warning signs, when to see a doctor, "
             "and understanding your scan results. What would you like to know?",
    suggestions=[S_CARE, S_WARNING, S_RESULT, S_DOCTOR],
)


@router.post("/message", response_model=ChatMessageResponse)
def send_chat_message(
    request: ChatMessageRequest,
    user: Optional[User] = Depends(optional_auth),
    db: Session = Depends(get_db),
):
    """Public endpoint: general foot-care guidance (rule-based)."""
    message = (request.message or "").strip()
    for pattern, response, suggestions in TOPICS:
        if pattern.search(message):
            # Opened from a scan result: tie the risk-level answer to that result.
            level = (request.context or {}).get("risk_level")
            if response is RESULT_LEVELS and level:
                response = f"Your scan came back as {level} risk.\n\n" + response
            return ChatMessageResponse(response=response, suggestions=suggestions)
    return DEFAULT
