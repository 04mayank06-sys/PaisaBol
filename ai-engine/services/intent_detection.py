import os
import json
from unittest import result

from dotenv import load_dotenv
from sarvamai import SarvamAI


load_dotenv()

API_KEY = os.getenv("SARVAM_API_KEY")

if not API_KEY:
    raise ValueError("SARVAM_API_KEY not found in .env")


client = SarvamAI(
    api_subscription_key=API_KEY
)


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

    prompt = f"""
You are the intent detection system for PaisaBol,
an AI-powered personal finance assistant.

Analyse the user's message and identify their intent.

USER MESSAGE:
{user_text}

AVAILABLE INTENTS:

1. expense_recording:
   User is reporting an income or expense.

2. financial_question:
   User is asking about spending, budget,
   savings, transactions or financial insights.

3. general_conversation:
   Greetings or general conversation.

4. unclear:
   The message is incomplete or its intent
   cannot be confidently determined.

IMPORTANT RULES:

- Do not confuse reporting an expense with asking
  about an expense.
- Understand Hindi, English and Hinglish.
- Do not invent information.
- Return ONLY valid JSON.

RESPONSE FORMAT:

{{
    "intent": "expense_recording",
    "confidence": 0.98,
    "reason": "User is reporting a purchase.",
    "language": "hinglish"
}}

The intent must be one of the four available intents.
Confidence must be between 0 and 1.

Language must be exactly one of:
- english
- hindi
- hinglish

Detect the language of the user's actual message.
- english: Primarily English.
- hindi: Primarily Hindi.
- hinglish: Natural mixture of Hindi and English.

Detect language independently for every message.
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

        # Remove possible Markdown formatting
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

        allowed_languages = {"english", "hindi", "hinglish"}

        language = str(result.get("language", "")).lower().strip()

        if language not in allowed_languages:
            raise ValueError("Invalid language returned by Sarvam")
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