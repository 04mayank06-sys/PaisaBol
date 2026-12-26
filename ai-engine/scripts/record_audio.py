import sys
from pathlib import Path
import sounddevice as sd
from scipy.io.wavfile import write
from services.finance_pipeline import process_user_voice


# Project directories
PROJECT_ROOT = Path(__file__).resolve().parent.parent
INPUT_DIR = PROJECT_ROOT / "audio" / "input"

INPUT_DIR.mkdir(parents=True, exist_ok=True)

# Recording settings
SAMPLE_RATE = 16000
DURATION = 8

print("\n========== PAISABOL MICROPHONE ==========")

input("\nPress ENTER to start speaking...")

print("\nRecording... Speak now!")

audio = sd.rec(
    int(DURATION * SAMPLE_RATE),
    samplerate=SAMPLE_RATE,
    channels=1,
    dtype="int16"
)

sd.wait()

print("\nRecording completed!")

# Save recording
output_file = INPUT_DIR / "microphone_input.wav"

write(
    str(output_file),
    SAMPLE_RATE,
    audio
)

print(f"\nAudio saved: {output_file}")


# Existing financial data (temporary demo data)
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


# Send recording to PaisaBol AI
print("\n========== PROCESSING WITH PAISABOL AI ==========")

try:

    result = process_user_voice(
        audio_path=str(output_file),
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

    elif result["intent"] in ["financial_question", "general_conversation"]:

        print("\nPaisaBol Response:")
        print(result["answer"])

        print("\nAudio Response:")
        print(result["audio_file"])

    else:
        print("\nMessage:", result["message"])

except Exception as e:

    print("\nPaisaBol processing failed:", e)