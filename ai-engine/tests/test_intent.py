from services.intent_detection import detect_intent


test_messages = [
    # English expense recording
    "I spent 300 rupees on lunch today.",

    # Hindi expense recording
    "आज मैंने दोपहर के खाने पर 300 रुपये खर्च किए।",

    # Hinglish expense recording
    "Aaj maine lunch pe 300 rupees spend kiye.",

    # Financial questions
    "Mere budget mein kitne paise bache hain?",
    "How much did I spend this month?",

    # General conversation - English
    "Hi",
    "Hello",
    "Hello PaisaBol!",
    "How are you?",
    "Who are you?",
    "Tell me a joke",
    "Thank you!",

    # General conversation - Hinglish
    "Kaise ho?",
    "Kya haal hai?",
    "Koi joke sunao",

    # Mixed messages - must not become general conversation
    "Hi, I spent 200 rupees on coffee.",
    "Hello, how much did I spend today?",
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