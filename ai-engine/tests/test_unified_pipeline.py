from services.finance_pipeline import process_user_voice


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

    result = process_user_voice(
        audio_path="audio/output/general_conversation.wav",
        transactions=transactions,
        monthly_budget=monthly_budget
    )

    print("\n========== FINAL RESULT ==========")

    print("Success:", result["success"])

    print("Intent:", result["intent"])

    print("Transcript:", result["transcript"])

    if result["intent"] == "expense_recording":

        print("\nExtracted Transactions:")

        for transaction in result["transactions"]:
            print(transaction)

    elif result["intent"] == "financial_question":

        print("\nFinancial Answer:")
        print(result["answer"])

        print("\nAudio:")
        print(result["audio_file"])

    elif result["intent"] == "general_conversation":

        print("\nResponse:")
        print(result["answer"])

        print("\nAudio:")
        print(result["audio_file"])

    else:

        print("\nMessage:")
        print(result["message"])

except Exception as e:

    print("\nUnified pipeline failed:", e)