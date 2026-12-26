import os
from pathlib import Path
from dotenv import load_dotenv
from sarvamai import SarvamAI

# Project directory
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Load environment variables from project root
load_dotenv(PROJECT_ROOT / ".env")

API_KEY = os.getenv("SARVAM_API_KEY")


def transcribe_audio(audio_path: str, keyterms=None) -> str:
    """
    Convert an audio file into text using Sarvam Saaras v4.
    """

    if not API_KEY:
        raise ValueError("SARVAM_API_KEY not found in .env")

    audio_path = Path(audio_path)

    if not audio_path.is_absolute():
        audio_path = PROJECT_ROOT / audio_path

    if not audio_path.exists():
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    client = SarvamAI(
        api_subscription_key=API_KEY
    )

    try:
        print("Sending audio to Sarvam Saaras v4...")

        with open(audio_path, "rb") as audio_file:

            response = client.speech_to_text.transcribe(
                file=audio_file,
                model="saaras:v4",
                mode="transcribe",
                keyterms=keyterms
            )

        transcript = response.transcript

        print("Transcription successful!")

        return transcript

    except Exception as e:
        print(f"Transcription failed: {e}")
        raise