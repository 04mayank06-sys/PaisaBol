from app.config import settings
from app.services import mock_ai

try:
    from app.services import sarvam_ai
except ImportError:
    sarvam_ai = None


def extract_expense(text: str) -> dict:
    if settings.MOCK_AI or not sarvam_ai:
        return mock_ai.extract_expense(text)
    return sarvam_ai.extract_expense(text)

def detect_user_intent(text: str) -> dict:
    if settings.MOCK_AI or not sarvam_ai:
        return {
            "intent": "unclear",
            "confidence": 0.0,
            "reason": "Intent detection unavailable"
        }
    return sarvam_ai.detect_user_intent(text)

def transcribe_audio(audio_bytes: bytes) -> str:
    if settings.MOCK_AI or not sarvam_ai:
        return mock_ai.transcribe_audio(audio_bytes)
    return sarvam_ai.transcribe_audio(audio_bytes)


def generate_financial_insight(context: dict, user_message: str) -> str:
    if settings.MOCK_AI or not sarvam_ai:
        return mock_ai.generate_financial_insight(context, user_message)
    return sarvam_ai.generate_financial_insight(context, user_message)

def generate_general_response(
    user_message: str,
    language: str = "english"
) -> str:
    """
    Generate a response for general conversation.
    """

    if settings.MOCK_AI or not sarvam_ai:
        return "Hi! I'm PaisaBol, your friendly AI assistant. How can I help you today?"

    return sarvam_ai.generate_general_response(
        user_message=user_message,
        language=language
    )

def generate_speech(text: str, language: str = "hi-IN") -> bytes:
    if settings.MOCK_AI or not sarvam_ai:
        return mock_ai.generate_speech(text, language)
    return sarvam_ai.generate_speech(text, language)

