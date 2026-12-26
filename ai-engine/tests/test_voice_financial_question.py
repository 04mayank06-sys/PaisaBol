from services.finance_pipeline import process_voice_financial_question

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

try:

    result = process_voice_financial_question(
        audio_path="audio/input/voice_question.wav",
        transactions=transactions,
        monthly_budget=monthly_budget
    )

    print("\n========== FINAL RESULT ==========")

    print("\nTranscribed Question:")
    print(result["transcribed_question"])

    print("\nFinancial Answer:")
    print(result["answer"])

    print("\nAudio Response:")
    print(result["audio_file"])

except Exception as e:

    print("\nPipeline failed:", e)