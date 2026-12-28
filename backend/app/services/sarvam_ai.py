import sys
import os
import tempfile
from pathlib import Path
from datetime import date
from app.config import settings

# 1. Forward the API key from backend settings to environment
if settings.SARVAM_API_KEY:
    os.environ["SARVAM_API_KEY"] = settings.SARVAM_API_KEY

# 2. Add ai-engine directory to Python's import path
AI_ENGINE_PATH = Path(__file__).resolve().parent.parent.parent.parent / "ai-engine"
if str(AI_ENGINE_PATH) not in sys.path:
    sys.path.insert(0, str(AI_ENGINE_PATH))

# 3. Import Member 3's tested services
try:
    from services.expense_extraction import extract_expense as sarvam_extract_expense
    from services.transcription_service import transcribe_audio as sarvam_transcribe_audio
    from services.financial_insights import generate_financial_insight as sarvam_financial_insight
    from services.speech_service import generate_speech as sarvam_generate_speech
    from services.intent_detection import detect_intent as sarvam_detect_intent
    from services.general_conversation import generate_general_response as sarvam_general_response
except ImportError as e:
    print(f"Warning: Could not import ai-engine services: {e}")
    sarvam_extract_expense = None
    sarvam_transcribe_audio = None
    sarvam_financial_insight = None
    sarvam_generate_speech = None
    sarvam_detect_intent = None
    sarvam_general_response = None

def extract_expense(text: str) -> dict:
    """
    Adapter: Maps Member 3's multi-transaction extraction to backend schema.
    """
    if not sarvam_extract_expense:
        raise RuntimeError("Sarvam AI engine not found in ai-engine/services")

    result = sarvam_extract_expense(text)
    transactions = result.get("transactions", [])

    if transactions:
        # Take primary transaction
        tx = transactions[0]
        return {
            "amount": float(tx.get("amount", 0.0)),
            "currency": tx.get("currency", "INR"),
            "category": tx.get("category", "Other").lower(),
            "description": tx.get("description", text),
            "date": date.today(),
            "transaction_type": tx.get("transaction_type", "expense"),
            "confidence_score": 0.98 if not result.get("needs_clarification") else 0.60,
        }

    # Fallback if no specific transaction parsed
    return {
        "amount": 0.0,
        "currency": "INR",
        "category": "miscellaneous",
        "description": result.get("clarification_question") or text,
        "date": date.today(),
        "transaction_type": "expense",
        "confidence_score": 0.50,
    }
def detect_user_intent(text: str) -> dict:
    """Detect user intent and language using Sarvam 105B."""
    if not sarvam_detect_intent:
        raise RuntimeError("Sarvam intent detection service unavailable")

    return sarvam_detect_intent(text)

def transcribe_audio(audio_bytes: bytes) -> str:
    """
    Adapter: Converts incoming audio bytes to a temp WAV file,
    calls Saaras v4, and cleans up the temp file.
    """
    if not sarvam_transcribe_audio:
        raise RuntimeError("Sarvam STT service not found in ai-engine/services")

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        transcript = sarvam_transcribe_audio(tmp_path)
        return transcript
    finally:
        if os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass


def generate_financial_insight(context: dict, user_message: str) -> str:
    """
    Adapter: Passes backend's calculated financial summary into Sarvam 105B
    with explicit budget-usage math so category share is never confused with
    monthly budget percentage.
    """
    if not sarvam_financial_insight:
        raise RuntimeError("Sarvam Insights service not found in ai-engine/services")

    total_budget = float(context.get("total_budget") or 0.0)
    total_expense = float(context.get("total_expense") or 0.0)
    total_income = float(context.get("total_income") or 0.0)
    top_cat = (context.get("top_spending_category") or "Food").capitalize()

    remaining_budget = context.get("remaining_budget")
    if remaining_budget is None:
        remaining_budget = max(0.0, total_budget - total_expense) if total_budget > 0 else 0.0
    remaining_budget = float(remaining_budget)

    budget_used_percent = context.get("budget_used_percent")
    if budget_used_percent is None:
        budget_used_percent = (
            round((total_expense / total_budget) * 100.0, 2) if total_budget > 0 else 0.0
        )
    budget_used_percent = float(budget_used_percent)

    # Provide computed transaction snapshot to Member 3's function
    if total_expense > 0.0:
        tx_list = [
            {
                "amount": total_expense,
                "category": top_cat,
                "transaction_type": "expense",
            }
        ]
    else:
        tx_list = []

    grounded_question = (
        f"{user_message}\n\n"
        f"[VERIFIED METRICS - DO NOT RECALCULATE OR SWAP]\n"
        f"- Monthly budget: ₹{total_budget:,.2f}\n"
        f"- Total expenses this month: ₹{total_expense:,.2f}\n"
        f"- Total income this month: ₹{total_income:,.2f}\n"
        f"- Remaining budget: ₹{remaining_budget:,.2f}\n"
        f"- Budget used: {budget_used_percent:.2f}% of monthly budget\n"
        f"- Top spending category: {top_cat} (100% of spending only if no other categories exist; "
        f"NEVER state category spending share as % of monthly budget)\n"
        f"- Rule: Reply in the same language/style as the user's question and use exact figures above."
    )

    res = sarvam_financial_insight(
        transactions=tx_list,
        monthly_budget=total_budget if total_budget > 0 else 10000.0,
        question=grounded_question,
    )
    return res.get("insight", "Financial analysis completed.")


def generate_speech(text: str, language: str = "hi-IN") -> bytes:
    """
    Adapter: Calls Bulbul v4 Pro, reads the generated audio file into bytes,
    and returns it to the API response.
    """
    if not sarvam_generate_speech:
        raise RuntimeError("Sarvam TTS service not found in ai-engine/services")

    # Limit text to 450 chars to fit Bulbul Pro limit
    clean_text = text[:450].replace("*", "").replace("#", "")
    audio_path = sarvam_generate_speech(
    text=clean_text,
    language=language
    )

    if audio_path and os.path.exists(audio_path):
        try:
            with open(audio_path, "rb") as f:
                return f.read()
        finally:
            try:
                os.remove(audio_path)
            except Exception:
                pass

    raise FileNotFoundError("Audio generation failed: output file not found")

def generate_general_response(
    user_message: str,
    language: str = "english"
) -> str:
    """
    Adapter: Generates natural responses for general conversation.
    """

    if not sarvam_general_response:
        raise RuntimeError(
            "General conversation service unavailable"
        )

    return sarvam_general_response(
        user_message=user_message,
        language=language
    )