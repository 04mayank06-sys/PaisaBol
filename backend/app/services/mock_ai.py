import re
from datetime import date


def extract_expense(text: str) -> dict:
    text_lower = text.lower()

    # Extract Amount
    amount_match = re.search(r'(?:rs\.?|inr|₹|rupaye|rupees)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rs\.?|inr|₹|rupaye|rupees)?', text_lower)
    amount = float(amount_match.group(1)) if amount_match else 100.0

    # Extract Type
    tx_type = "income" if any(w in text_lower for w in ["salary", "credited", "mila", "aaye", "income", "paisa aaya"]) else "expense"

    # Categorize
    categories = {
        "food": ["lunch", "dinner", "breakfast", "swiggy", "zomato", "khana", "chai", "samosa", "restaurant", "dhaba", "coffee"],
        "transport": ["petrol", "diesel", "auto", "uber", "ola", "metro", "bus", "cab", "fare", "kiraya"],
        "groceries": ["groceries", "rashan", "doodh", "milk", "vegetables", "sabzi", "blinkit", "zepto", "instamart"],
        "shopping": ["amazon", "flipkart", "kapde", "clothes", "shoes", "shopping", "myntra"],
        "bills": ["electricity", "bijli", "recharge", "wifi", "rent", "water", "bill", "cylinder", "gas"],
        "entertainment": ["movie", "cinema", "netflix", "prime", "hotstar", "game"],
        "health": ["medicine", "dawai", "doctor", "hospital", "pharmacy", "medical"],
        "salary": ["salary", "tankhwah", "stipend", "freelance"],
    }

    detected_category = "miscellaneous"
    for cat, keywords in categories.items():
        if any(kw in text_lower for kw in keywords):
            detected_category = cat
            break

    return {
        "amount": amount,
        "currency": "INR",
        "category": detected_category,
        "description": text.strip(),
        "date": date.today(),
        "transaction_type": tx_type,
        "confidence_score": 0.96,
    }


def transcribe_audio(audio_bytes: bytes) -> str:
    return "Maine doston ke saath 350 rupaye ka dinner kiya"


def generate_financial_insight(context: dict, user_message: str) -> str:
    total_exp = context.get("total_expense", 0.0)
    top_cat = context.get("top_spending_category", "food")
    savings = context.get("net_savings", 0.0)

    if "budget" in user_message.lower() or "kitna" in user_message.lower():
        return f"Aapka iss mahine ka total kharcha ₹{total_exp:.2f} hai. Sabse zyada kharcha '{top_cat}' category me hua hai. Agar aap thoda '{top_cat}' par control karenge toh ₹{abs(savings):.2f} bacha sakte hain! 💡"
    
    return f"Namaste! PaisaBol Coach here. Iss mahine aapne ₹{total_exp:.2f} spend kiye hain. Aapki top spending '{top_cat}' par rahi hai. Aur madad ke liye poochiye!"


def generate_speech(text: str, language: str = "hi-IN") -> bytes:
    return b'RIFF$\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00D\xac\x00\x00\x88X\x01\x00\x02\x00\x10\x00data\x00\x00\x00\x00'
