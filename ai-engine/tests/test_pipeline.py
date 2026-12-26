from services.finance_pipeline import process_voice_expense

audio_path = "audio/output/test_voice.wav"
try:

    result = process_voice_expense(audio_path)

    print("\n========== FINAL RESULT ==========")

    print("\nOriginal Transcript:")
    print(result["original_transcript"])

    print("\nExtracted Transactions:")

    for transaction in result["transactions"]:

        print("\nAmount:", transaction["amount"])
        print("Category:", transaction["category"])
        print("Description:", transaction["description"])
        print("Type:", transaction["transaction_type"])

    print("\nNeeds Clarification:", result["needs_clarification"])

    print("=================================")

except Exception as e:

    print("Pipeline failed:", e)