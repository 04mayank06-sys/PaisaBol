import os
import json

from dotenv import load_dotenv
from sarvamai import SarvamAI
from pydantic import BaseModel, Field, ValidationError
from typing import Literal, Optional

# Load environment variables
load_dotenv()

API_KEY = os.getenv("SARVAM_API_KEY")

if not API_KEY:
    raise ValueError("SARVAM_API_KEY not found in .env")

# Initialize Sarvam client
client = SarvamAI(
    api_subscription_key=API_KEY
)


# Define transaction structure
class Transaction(BaseModel):

    amount: float = Field(gt=0)

    currency: str = "INR"

    category: Literal[
        "Food",
        "Groceries",
        "Transport",
        "Shopping",
        "Entertainment",
        "Healthcare",
        "Education",
        "Bills",
        "Travel",
        "Other"
    ]

    description: str

    transaction_type: Literal["expense", "income"]


class ExpenseExtractionResult(BaseModel):

    transactions: list[Transaction]

    needs_clarification: bool = False

    clarification_question: Optional[str] = None


def extract_expense(text: str) -> dict:
    """
    Extract one or multiple financial transactions
    from Hindi, English or Hinglish text.
    """

    if not text or not text.strip():
        raise ValueError("Input text cannot be empty")

    system_prompt = """
You are the expense extraction engine of PaisaBol,
a multilingual personal finance application.

Your task is to extract ALL financial transactions
from the user's message.

The user may speak in Hindi, English or Hinglish.

IMPORTANT EXTRACTION RULES:

1. Extract EVERY individual transaction mentioned.
2. Never ignore an amount mentioned by the user.
3. Extract the exact amount without modification.
4. Default currency to INR.
5. Identify the appropriate category.
6. Identify whether the transaction is an expense or income.
7. For money spent or paid, use "expense".
8. For money received or earned, use "income".
9. Never invent transactions or amounts.
10. Preserve the original meaning in the description.

SUPPORTED CATEGORIES:

Food, Groceries, Transport, Shopping,
Entertainment, Healthcare, Education,
Bills, Travel, Other.

EVERY transaction MUST contain these five fields:

- amount
- currency
- category
- description
- transaction_type

If an amount is missing or ambiguous,
set needs_clarification to true.

If no financial transaction exists,
return an empty transactions list.

EXAMPLE INPUT:

"Aaj maine 300 rupees lunch pe,
150 rupees petrol pe aur
500 rupees groceries pe kharch kiye."

EXPECTED OUTPUT:

{
    "transactions": [
        {
            "amount": 300,
            "currency": "INR",
            "category": "Food",
            "description": "Lunch",
            "transaction_type": "expense"
        },
        {
            "amount": 150,
            "currency": "INR",
            "category": "Transport",
            "description": "Petrol",
            "transaction_type": "expense"
        },
        {
            "amount": 500,
            "currency": "INR",
            "category": "Groceries",
            "description": "Groceries",
            "transaction_type": "expense"
        }
    ],
    "needs_clarification": false,
    "clarification_question": null
}

Return ONLY valid JSON.
Do not include markdown or explanations.
"""

    try:

        print("Sending text to Sarvam 105B...")

        response = client.chat.completions_v2(
            model="sarvam-105b",

            messages=[
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": text
                }
            ],

            response_format={
                "type": "json_object"
            },

            temperature=0.1,
            reasoning_effort=None,
            max_tokens=1000
        )

        result_text = response.choices[0].message.content
        print("\nRAW SARVAM RESPONSE:")
        print(result_text)

        # Convert JSON string into Python dictionary
        result_data = json.loads(result_text)
        # Ensure every transaction has a transaction_type
        for transaction in result_data.get("transactions", []):
            if not transaction.get("transaction_type"):
                transaction["transaction_type"] = "expense"

        # Validate using Pydantic
        validated_result = ExpenseExtractionResult.model_validate(
            result_data
        )

        print("Expense extraction successful!")

        return validated_result.model_dump()

    except (json.JSONDecodeError, ValidationError) as e:

        print("Invalid AI response:", e)
        raise

    except Exception as e:

        print("Expense extraction failed:", e)
        raise