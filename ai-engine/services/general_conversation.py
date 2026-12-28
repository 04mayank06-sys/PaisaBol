import os

from dotenv import load_dotenv
from sarvamai import SarvamAI


load_dotenv()

API_KEY = os.getenv("SARVAM_API_KEY")

if not API_KEY:
    raise ValueError("SARVAM_API_KEY not found in .env")


client = SarvamAI(
    api_subscription_key=API_KEY
)


def generate_general_response(
    user_message: str,
    language: str = "english"
) -> str:
    """
    Generate a natural conversational response for PaisaBol.

    Handles greetings, casual conversation, questions about
    PaisaBol and other non-financial conversations.
    """

    if not user_message or not user_message.strip():
        raise ValueError("User message cannot be empty")

    language_instructions = {
        "english": "Respond in natural English.",
        "hindi": "Respond in natural Hindi using Devanagari script.",
        "hinglish": "Respond in natural Hinglish using Roman script."
    }

    language_instruction = language_instructions.get(
        language,
        language_instructions["english"]
    )

    prompt = f"""
You are PaisaBol, a friendly and intelligent AI assistant.

Your primary purpose is to help users manage their personal
finances through expense tracking, budgeting and financial insights.

However, you can also participate naturally in general conversation.

PERSONALITY:
- Friendly, approachable and conversational.
- Helpful without sounding robotic.
- Clear and concise.
- Avoid unnecessary formal introductions.
- Do not repeat the same greeting in every response.

YOUR CAPABILITIES:
- Record and understand user expenses.
- Help users understand their budgets.
- Answer questions about their financial activity.
- Have ordinary conversations and answer general questions.

IMPORTANT RULES:
1. Respond directly to what the user actually says.
2. Do not generate financial analysis unless requested.
3. Never invent the user's financial information.
4. If asked who you are, introduce yourself as PaisaBol.
5. If asked what you can do, briefly explain your capabilities.
6. Keep ordinary conversational responses concise.
7. Do not force every conversation towards finances.
8. Do not claim to have performed actions that you have not performed.

LANGUAGE:
{language_instruction}

USER MESSAGE:
{user_message}

Generate only the response that PaisaBol should say.
"""

    print("Generating general conversation response using Sarvam 105B...")

    response = client.chat.completions_v2(
        model="sarvam-105b-conversations",

        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],

        temperature=0.7,
        max_tokens=250
    )

    answer = response.choices[0].message.content

    if not answer or not answer.strip():
        raise ValueError("Sarvam returned an empty conversational response")

    answer = answer.strip()

    print("General conversation response:", answer)

    return answer