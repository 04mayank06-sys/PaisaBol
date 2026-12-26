from services.financial_insights import generate_financial_insight

transactions = [
    {
        "amount": 5000,
        "category": "Food",
        "transaction_type": "expense"
    },
    {
        "amount": 3000,
        "category": "Transport",
        "transaction_type": "expense"
    },
    {
        "amount": 4000,
        "category": "Shopping",
        "transaction_type": "expense"
    },
    {
        "amount": 2000,
        "category": "Entertainment",
        "transaction_type": "expense"
    }
]

monthly_budget = 18000

question = "Where am I spending most of my money and how can I save more?"

try:

    result = generate_financial_insight(
        transactions,
        monthly_budget,
        question
    )

    print("\n========== FINANCIAL ANALYSIS ==========")

    print("\nCalculated Data:")

    for key, value in result["financial_data"].items():
        print(f"{key}: {value}")

    print("\nPaisaBol AI Response:")
    print(result["insight"])

    print("\n========================================")

except Exception as e:

    print("Test failed:", e)