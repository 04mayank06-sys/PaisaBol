from services.general_conversation import generate_general_response


test_messages = [
    ("Hi", "english"),
    ("How are you?", "english"),
    ("Who are you?", "english"),
    ("What can you do?", "english"),
    ("Tell me a joke", "english"),
    ("Kaise ho?", "hinglish"),
    ("Aap kaun hain?", "hindi"),
]


for message, language in test_messages:

    print("\n================================")

    print("USER MESSAGE:", message)
    print("LANGUAGE:", language)

    response = generate_general_response(
        user_message=message,
        language=language
    )

    print("\nPAISABOL RESPONSE:")
    print(response)