from services.finance_pipeline import process_financial_question


# Sample user transactions
transactions = [

    {
        "amount": 5000,
        "category": "Food",
        "description": "Restaurants and groceries",
        "transaction_type": "expense"
    },

    {
        "amount": 3000,
        "category": "Transport",
        "description": "Petrol and travel",
        "transaction_type": "expense"
    },

    {
        "amount": 4000,
        "category": "Shopping",
        "description": "Clothes and accessories",
        "transaction_type": "expense"
    },

    {
        "amount": 2000,
        "category": "Entertainment",
        "description": "Movies and outings",
        "transaction_type": "expense"
    }

]


monthly_budget = 18000

question = "Maine is month sabse zyada paise kahan kharch kiye aur mujhe paise kaise bachane chahiye?"


try:

    result = process_financial_question(
        question=question,
        transactions=transactions,
        monthly_budget=monthly_budget
    )

    print("\n========== FINAL RESULT ==========")

    print("\nUser Question:")
    print(result["question"])

    print("\nFinancial Analysis:")
    print(result["financial_data"])

    print("\nAI Answer:")
    print(result["answer"])

    print("\nAudio File:")
    print(result["audio_file"])

except Exception as e:

    print("\nFinancial question pipeline failed:", e)