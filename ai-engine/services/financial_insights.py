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


def calculate_spending(transactions: list, monthly_budget: float) -> dict:
    """
    Calculate spending statistics using Python.
    """

    expenses = [
        transaction for transaction in transactions
        if transaction["transaction_type"] == "expense"
    ]

    total_spending = sum(
        transaction["amount"] for transaction in expenses
    )

    category_spending = {}

    for transaction in expenses:

        category = transaction["category"]

        category_spending[category] = (
            category_spending.get(category, 0)
            + transaction["amount"]
        )

    highest_category = None

    if category_spending:
        highest_category = max(
            category_spending,
            key=category_spending.get
        )

    remaining_budget = monthly_budget - total_spending

    percentages = {}

    for category, amount in category_spending.items():

        percentages[category] = round(
            (amount / total_spending) * 100, 2
        ) if total_spending else 0

    return {
        "total_spending": total_spending,
        "monthly_budget": monthly_budget,
        "remaining_budget": remaining_budget,
        "budget_exceeded": total_spending > monthly_budget,
        "category_spending": category_spending,
        "category_percentages": percentages,
        "highest_spending_category": highest_category
    }


def generate_financial_insight(
    transactions: list,
    monthly_budget: float,
    question: str
) -> dict:
    """
    Generate personalised financial insights using Sarvam 105B.
    """

    if not transactions:
        raise ValueError("No transaction data provided")

    if not question.strip():
        raise ValueError("Question cannot be empty")

    # Calculate actual financial statistics
    financial_data = calculate_spending(
        transactions,
        monthly_budget
    )

    prompt = f"""
    You are PaisaBol, a friendly personal finance assistant.

    Analyse the following financial information.

    FINANCIAL DATA:
    {financial_data}

    USER QUESTION:
    {question}

    INSTRUCTIONS:

    1. Answer the user's question clearly.
    2. Use only the provided financial data.
    3. Never invent financial figures.
    4. Give practical saving suggestions where relevant.
    5. Be conversational and easy to understand.
    6. Identify the language of the user's latest message.
7. If the user speaks English, respond entirely in natural English.
8. If the user speaks Hindi, respond entirely in Hindi.
9. If the user speaks Hinglish, respond in natural Hinglish.
10. Never mix languages unless the user does.
11. Never assume the user prefers Hinglish just because they use
    Indian currency or mention Indian financial terms.

12. The response must contain fewer than 450 characters.

13. Prioritise the direct answer and the most useful
    financial recommendation.

14. Avoid lengthy explanations, markdown formatting
    and unnecessary bullet points.

15. Make the response sound natural when spoken aloud.

    Return the response entirely in the language identified from the user's latest message.
    """

    try:

        print("Generating financial insights using Sarvam 105B...")

        response = client.chat.completions_v2(
    model="sarvam-105b-conversations",

    messages=[
        {
            "role": "system",
            "content": "You are PaisaBol, a friendly and intelligent personal finance assistant. Give concise, accurate and helpful financial explanations."
        },
        {
            "role": "user",
            "content": prompt
        }
    ],

    temperature=0.3,
    max_tokens=1000
)

        choice = response.choices[0]
        message = choice.message

        print("\nDEBUG INFORMATION")
        print("Finish reason:", choice.finish_reason)
        print("Content:", message.content)
        print("Reasoning:", message.reasoning_content)
        print("Usage:", response.usage)

        answer = message.content

        if not answer:
            raise ValueError(
                f"Sarvam returned empty content. "
                f"Finish reason: {choice.finish_reason}"
            )

        return {
            "financial_data": financial_data,
            "insight": answer
        }

    except Exception as e:

        print("Financial insight generation failed:", e)
        raise