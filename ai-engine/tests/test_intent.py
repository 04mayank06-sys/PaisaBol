from services.intent_detection import detect_intent


test_messages = [

    "Aaj maine 300 rupees lunch pe kharch kiye.",

    "Maine is month sabse zyada paise kahan kharch kiye?",

    "Mere budget mein kitne paise bache hain?",

    "Kal 500 rupees petrol pe kharch kiye.",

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