import os
import json
import re

from dotenv import load_dotenv
from sarvamai import SarvamAI


load_dotenv()

API_KEY = os.getenv("SARVAM_API_KEY")

if not API_KEY:
    raise ValueError("SARVAM_API_KEY not found in .env")


client = SarvamAI(
    api_subscription_key=API_KEY
)


# Pure greetings and small-talk expressions.
# These are matched against the ENTIRE message,
# so mixed financial messages still reach Sarvam.

ENGLISH_GENERAL = {
    "hi",
    "hello",
    "hey",
    "hi there",
    "hello there",
    "hey there",
    "good morning",
    "good afternoon",
    "good evening",
    "good night",
    "how are you",
    "how are you doing",
    "how is it going",
    "how's it going",
    "what's up",
    "who are you",
    "what can you do",
    "tell me a joke",
    "make me laugh",
    "thank you",
    "thanks",
    "bye",
    "goodbye",
}

HINDI_GENERAL = {
    "नमस्ते",
    "नमस्कार",
    "आप कैसे हैं",
    "कैसे हो",
    "आप कौन हैं",
    "शुक्रिया",
    "धन्यवाद",
}

HINGLISH_GENERAL = {
    "kaise ho",
    "kaise hain",
    "kya haal hai",
    "aap kaise ho",
    "aap kaun ho",
    "tum kaun ho",
    "kya kar rahe ho",
    "koi joke sunao",
    "ek joke sunao",
    "majak sunao",
    "shukriya",
    "badhiya",
}


def normalize_text(text: str) -> str:
    """Normalize text for exact small-talk matching."""

    text = text.lower().strip()
    text = re.sub(r"[^\w\s']", "", text)
    text = re.sub(r"\s+", " ", text)

    return text


def detect_simple_conversation(user_text: str):
    """
    Identify obvious greetings and small talk.

    Only matches complete messages.
    Does not override messages containing financial information.
    """

    normalized = normalize_text(user_text)

    if normalized in ENGLISH_GENERAL:
        return {
            "intent": "general_conversation",
            "confidence": 0.99,
            "reason": "Recognized English greeting or small talk.",
            "language": "english",
        }

    if normalized in HINDI_GENERAL:
        return {
            "intent": "general_conversation",
            "confidence": 0.99,
            "reason": "Recognized Hindi greeting or small talk.",
            "language": "hindi",
        }

    if normalized in HINGLISH_GENERAL:
        return {
            "intent": "general_conversation",
            "confidence": 0.99,
            "reason": "Recognized Hinglish greeting or small talk.",
            "language": "hinglish",
        }

    return None


def detect_intent(user_text: str) -> dict:
    """
    Identify what the user wants to do.

    Supported intents:
    1. expense_recording
    2. financial_question
    3. general_conversation
    4. unclear
    """

    if not user_text or not user_text.strip():
        raise ValueError("User input cannot be empty")

    # STEP 1: Handle obvious greetings and small talk.
    simple_result = detect_simple_conversation(user_text)

    if simple_result:
        print("Detected simple conversation:", simple_result["intent"])
        return simple_result

    # STEP 2: Use Sarvam for all other messages.
    prompt = f"""
You are the intent detection system for PaisaBol,
an AI-powered personal finance assistant.

Classify the user's ACTUAL message into exactly one intent.

USER MESSAGE:
{user_text}

AVAILABLE INTENTS:

1. expense_recording:
   The user is reporting an income or expense.
   Examples:
   - I spent 200 rupees on lunch.
   - I bought groceries for 500.
   - Add 1000 rupees as my salary.
   - Aaj 300 ka petrol bharwaya.
   - Maine 200 rupaye kharch kiye.

2. financial_question:
   The user is asking about their finances.
   Examples:
   - How much did I spend this month?
   - What is my remaining budget?
   - Which category costs me the most?
   - How much did I save?
   - Mera total kharcha kitna hai?

3. general_conversation:
   The user is having ordinary conversation that is
   not about recording or analysing finances.
   Examples:
   - Hi, how are you?
   - Who are you?
   - What can you do?
   - Tell me a joke.
   - Thank you!
   - Good morning.

4. unclear:
   The message is incomplete or its intent cannot
   be confidently determined.

IMPORTANT CLASSIFICATION RULES:

- A greeting followed by an expense is expense_recording.
  Example: "Hi, I spent 200 on lunch."

- A greeting followed by a financial question is
  financial_question.
  Example: "Hello, how much did I spend today?"

- Do not classify every question as financial_question.

- Do not classify ordinary conversation as a
  financial_question merely because PaisaBol is
  a personal finance assistant.

- Asking who PaisaBol is or what it can do is
  general_conversation.

- Distinguish reporting an expense from asking
  about an expense.

- Understand Hindi, English and Hinglish.

- Detect the language of the user's actual message.

- Never invent information.

Return ONLY valid JSON in this format:

{{
    "intent": "general_conversation",
    "confidence": 0.98,
    "reason": "User is greeting the assistant.",
    "language": "english"
}}

The intent must be one of the four available intents.
Confidence must be between 0 and 1.

Language must be exactly one of:
- english
- hindi
- hinglish
"""

    try:

        print("Detecting user intent using Sarvam 105B...")

        response = client.chat.completions_v2(
            model="sarvam-105b-conversations",

            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],

            temperature=0,
            max_tokens=200
        )

        answer = response.choices[0].message.content

        if not answer:
            raise ValueError("Sarvam returned empty intent response")

        answer = answer.strip()

        if answer.startswith("```"):
            answer = answer.split("\n", 1)[1]
            answer = answer.rsplit("```", 1)[0]

        result = json.loads(answer)

        allowed_intents = {
            "expense_recording",
            "financial_question",
            "general_conversation",
            "unclear"
        }

        if result.get("intent") not in allowed_intents:
            raise ValueError("Invalid intent returned by Sarvam")

        confidence = float(result.get("confidence", 0))

        if not 0 <= confidence <= 1:
            raise ValueError("Invalid confidence score")

        allowed_languages = {
            "english",
            "hindi",
            "hinglish"
        }

        language = str(
            result.get("language", "")
        ).lower().strip()

        if language not in allowed_languages:
            raise ValueError("Invalid language returned by Sarvam")

        print("Detected intent:", result["intent"])
        print("Detected language:", language)

        return {
            "intent": result["intent"],
            "confidence": confidence,
            "reason": result.get("reason", ""),
            "language": language
        }

    except Exception as e:

        print("Intent detection failed:", e)
        raise