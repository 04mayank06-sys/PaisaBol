from services.speech_service import generate_speech

text = """
Hello PaisaBol!

Tum mere personal finance assistant ho.

Mujhe batao tum meri financial journey
mein kaise help kar sakte ho?
"""

generate_speech(
    text=text,
    output_file="general_conversation.wav"
)

print("Test audio generated!")