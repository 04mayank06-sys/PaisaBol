from services.intent_detection import detect_intent


test_messages = [
    # English
    "I spent 300 rupees on lunch today.",

    # Hindi
    "आज मैंने दोपहर के खाने पर 300 रुपये खर्च किए।",

    # Hinglish
    "Aaj maine lunch pe 300 rupees spend kiye.",

    # Financial question
    "Mere budget mein kitne paise bache hain?",

    # General conversation
    "Hello PaisaBol!"
]


for message in test_messages:

    print("\n================================")

    print("USER MESSAGE:")
    print(message)

    result = detect_intent(message)

    print("\nDETECTED INTENT:")
    print(result["intent"])

    print("CONFIDENCE:")
    print(result["confidence"])

    print("REASON:")
    print(result["reason"])

    print("LANGUAGE:")
    print(result["language"])