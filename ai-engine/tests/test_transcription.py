from services.transcription_service import transcribe_audio

# Use the existing generated audio for our first test
audio_path = "audio/output/paisabol_voice.wav"
try:
    result = transcribe_audio(
        audio_path=audio_path,
        keyterms=["PaisaBol", "Sarvam"]
    )

    print("\n========== TRANSCRIPTION RESULT ==========")
    print(result)
    print("==========================================")

except Exception as e:
    print("Test failed:", e)