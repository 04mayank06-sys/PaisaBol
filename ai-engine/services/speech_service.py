import os
from pathlib import Path

from dotenv import load_dotenv
from sarvamai import SarvamAI
from sarvamai.play import save


# Project directories
PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = PROJECT_ROOT / "audio" / "output"

# Create output directory if it doesn't exist
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Load environment variables
load_dotenv(PROJECT_ROOT / ".env")

API_KEY = os.getenv("SARVAM_API_KEY")


def generate_speech(
    text: str,
    output_file: str = "response.wav",
    language: str = "hi-IN"
):
    if not API_KEY:
        raise ValueError("SARVAM_API_KEY not found")

    if not text or not text.strip():
        raise ValueError("Text cannot be empty")

    client = SarvamAI(
        api_subscription_key=API_KEY,
        timeout=90
    )

    language_code = {
        "english": "en-IN",
        "en": "en-IN",
        "hindi": "hi-IN",
        "hi": "hi-IN",
        "hinglish": "hi-IN",
    }.get(language.lower(), language)

    response = client.text_to_speech.convert(
        text=text,
        language_code=language_code,
        model="bulbul:v4-pro",
        speaker="aparna_en_companion"
    )

    output_path = OUTPUT_DIR / Path(output_file).name

    save(response, str(output_path))

    print(f"Speech saved successfully: {output_path}")

    return str(output_path)