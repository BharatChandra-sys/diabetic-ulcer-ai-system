"""
Risk scoring shared by local and remote inference.

The score is a transparent sum of points, and `risk_breakdown` returns exactly those
points so the app can show the user what their score is made of (instead of
importance numbers that were not derived from the model).

  Photo analysis       0-40  (model probability that an ulcer/wound is present)
  Age                  0-10
  BMI                  0-10
  Years with diabetes  0-15
  Infection signs      0-15
"""
import re


INFECTION_POINTS = {"none": 0, "mild": 5, "moderate": 10, "severe": 15}


def risk_breakdown(p_abnormal, age, bmi, diabetes_duration, infection_signs):
    """Points contributed by each factor (all >= 0)."""
    age, bmi, years = float(age or 0), float(bmi or 0), float(diabetes_duration or 0)
    return {
        "Photo analysis": round(max(0.0, min(1.0, float(p_abnormal))) * 40, 1),
        "Age": 10 if age > 65 else 5 if age > 50 else 0,
        "BMI": 10 if bmi > 35 else 7 if bmi > 30 else 3 if bmi > 25 else 0,
        "Years with diabetes": 15 if years > 20 else 10 if years > 10 else 5 if years > 5 else 0,
        "Infection signs": INFECTION_POINTS.get(str(infection_signs or "none").lower(), 0),
    }


def risk_score_for(prediction, breakdown):
    score = min(round(sum(breakdown.values()), 1), 100)
    if prediction == "normal":
        # The photo looks healthy, so the scan result stays Low. General risk from age,
        # BMI and diabetes duration is what the separate health check reports.
        score = min(score, 19.0)
    return score


def classify_risk_level(score):
    if score < 20:
        return "Low"
    if score < 40:
        return "Moderate"
    if score < 70:
        return "High"
    return "Very High"


def get_severity(p_abnormal, prediction):
    """How strongly the photo shows an ulcer/wound; "None" when it looks healthy."""
    if prediction == "normal" or p_abnormal < 0.5:
        return "None"
    if p_abnormal > 0.9:
        return "Severe"
    if p_abnormal > 0.75:
        return "Moderate"
    return "Mild"


def get_recommendations(risk_level, prediction="normal"):
    if prediction == "normal" and risk_level == "Low":
        return [
            "No wound was found in this photo. Keep checking your feet every day.",
            "Have your feet examined by a clinician at least once a year.",
        ]
    recs = {
        "Low": [
            "Keep the area clean and dry, and check it every day.",
            "If it is not clearly better within a few days, show it to your doctor or nurse.",
        ],
        "Moderate": [
            "Book an appointment with your doctor or foot-care team to have it checked.",
            "Check the area daily and scan again in a few days to track changes.",
            "Keep pressure off the area and avoid walking barefoot.",
        ],
        "High": [
            "Contact your doctor or foot-care team within the next 1–2 days.",
            "Keep pressure off the area and keep it clean and covered.",
            "Check your blood sugar regularly; high sugar slows healing.",
        ],
        "Very High": [
            "Contact your doctor or foot-care team today.",
            "Seek urgent care if you have fever, spreading redness, swelling, a bad smell or severe pain.",
            "Keep pressure off the area until it has been examined.",
        ],
    }
    return recs.get(risk_level, recs["Moderate"])


def explanation_text(prediction, confidence, risk_score, risk_level, breakdown, age, bmi, diabetes_duration, infection_signs):
    lines = []
    if prediction in ("ulcer", "wound"):
        # The model reliably tells "something is wrong" from healthy skin, but on photos from new
        # sources it cannot reliably tell a diabetic ulcer from other wounds, so it doesn't name one.
        lines.append(f"The photo shows signs of an ulcer or wound that needs attention "
                     f"({min(confidence * 100, 99):.0f}% model confidence). The AI can't tell what type of wound it is, "
                     f"so please have a doctor or nurse look at it.")
    else:
        lines.append(f"No ulcer or wound was found in this photo ({min(confidence * 100, 99):.0f}% model confidence).")

    lines.append(f"Risk score {risk_score:.0f}/100 ({risk_level}).")
    contributors = sorted(((k, v) for k, v in breakdown.items() if v > 0), key=lambda kv: -kv[1])
    if contributors and prediction != "normal":
        parts = ", ".join(f"{k.lower()} (+{v:g})" for k, v in contributors[:3])
        lines.append(f"Biggest contributors: {parts}.")
    elif prediction == "normal" and any(v > 0 for k, v in breakdown.items() if k != "Photo analysis"):
        lines.append("Your health details still matter for future risk — see the health check for details.")
    return " ".join(lines)


def assess(prediction, confidence, p_abnormal, age, bmi, diabetes_duration, infection_signs):
    """Everything derived from the model output + health details, in one place."""
    breakdown = risk_breakdown(p_abnormal, age, bmi, diabetes_duration, infection_signs)
    score = risk_score_for(prediction, breakdown)
    level = classify_risk_level(score)
    return {
        "risk_score": score,
        "risk_level": level,
        "severity": get_severity(p_abnormal, prediction),
        "recommendations": get_recommendations(level, prediction),
        "risk_breakdown": breakdown,
        "explanation_text": explanation_text(prediction, confidence, score, level, breakdown,
                                             age, bmi, diabetes_duration, infection_signs),
    }


_OLD_TYPE_SENTENCE = re.compile(
    r"The photo shows (signs of a diabetic foot ulcer|a wound or sore that does not look like a typical diabetic ulcer) "
    r"\((\d+)% model confidence\)\.")


def current_explanation(text):
    """
    Scans saved before the wording change named a specific wound type. Rewrite that sentence on
    the way out so old results read the same as new ones.
    """
    if not text:
        return text
    return _OLD_TYPE_SENTENCE.sub(
        lambda m: f"The photo shows signs of an ulcer or wound that needs attention ({m.group(2)}% model confidence). "
                  f"The AI can't tell what type of wound it is, so please have a doctor or nurse look at it.", text)
