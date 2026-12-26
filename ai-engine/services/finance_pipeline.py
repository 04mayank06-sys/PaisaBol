from services.transcription_service import transcribe_audio
from services.expense_extraction import extract_expense
from services.financial_insights import generate_financial_insight
from services.speech_service import generate_speech
from services.intent_detection import detect_intent

def process_voice_expense(audio_path: str) -> dict:
    """
    Complete voice-to-expense pipeline.

    1. Convert voice into text using Saaras v4.
    2. Extract expenses using Sarvam 105B.
    3. Return structured transaction data.
    """

    print("\n========== PAISABOL VOICE PIPELINE ==========")

    # STEP 1: Speech to text
    print("\nStep 1: Transcribing audio...")

    transcript = transcribe_audio(audio_path)

    print("Transcribed text:", transcript)

    # STEP 2: Expense extraction
    print("\nStep 2: Extracting expenses...")

    expenses = extract_expense(transcript)

    print("Expense extraction successful!")

    # STEP 3: Return results
    result = {
        "original_transcript": transcript,
        "transactions": expenses["transactions"],
        "needs_clarification": expenses["needs_clarification"],
        "clarification_question": expenses["clarification_question"]
    }

    print("\n========== PIPELINE COMPLETED ==========")

    return result

def process_financial_question(
    question: str,
    transactions: list,
    monthly_budget: float
) -> dict:
    """
    Answer financial questions and generate a spoken response.

    1. Analyse financial data using Sarvam 105B.
    2. Generate a natural-language financial insight.
    3. Convert the answer into speech using Bulbul v4 Pro.
    """

    print("\n========== FINANCIAL QUESTION PIPELINE ==========")

    # STEP 1: Generate financial insights
    print("\nStep 1: Analysing financial data...")

    analysis = generate_financial_insight(
        transactions=transactions,
        monthly_budget=monthly_budget,
        question=question
    )

    answer = analysis["insight"]
    if len(answer) > 500:
        raise ValueError(
        f"Financial response is too long for Bulbul v4 Pro: "
        f"{len(answer)} characters."
    )

    print("\nPaisaBol AI Response:")
    print(answer)

    # STEP 2: Generate spoken response
    print("\nStep 2: Generating voice response...")

    audio_file = generate_speech(
        text=answer,
        output_file="financial_response.wav"
    )

    print("Voice response generated successfully!")

    print("\n========== PIPELINE COMPLETED ==========")

    return {
        "question": question,
        "financial_data": analysis["financial_data"],
        "answer": answer,
        "audio_file": audio_file
    }

def process_voice_financial_question(
    audio_path: str,
    transactions: list,
    monthly_budget: float
) -> dict:

    print("\n========== VOICE FINANCIAL QUESTION ==========")

    # Step 1: Transcribe user's question
    print("\nStep 1: Transcribing question...")

    question = transcribe_audio(audio_path)

    print("User Question:", question)

    # Step 2: Process financial question
    print("\nStep 2: Analysing financial question...")

    result = process_financial_question(
        question=question,
        transactions=transactions,
        monthly_budget=monthly_budget
    )

    return {
        "transcribed_question": question,
        "answer": result["answer"],
        "financial_data": result["financial_data"],
        "audio_file": result["audio_file"]
    }

def process_user_voice(
    audio_path: str,
    transactions: list,
    monthly_budget: float
) -> dict:

    """
    Central PaisaBol AI controller.

    1. Transcribes user audio.
    2. Detects user intent.
    3. Routes request to the appropriate workflow.
    4. Returns the final result.
    """

    print("\n========== PAISABOL AI ENGINE ==========")

    # STEP 1: Transcribe audio
    print("\nStep 1: Understanding user voice...")

    transcript = transcribe_audio(audio_path)

    print("User said:", transcript)

    # STEP 2: Detect intent
    print("\nStep 2: Detecting user intent...")

    intent_result = detect_intent(transcript)

    intent = intent_result["intent"]
    confidence = intent_result["confidence"]

    print("Detected intent:", intent)
    print("Confidence:", confidence)

    # STEP 3: Handle unclear intent
    if confidence < 0.70 or intent == "unclear":

        print("\nIntent unclear. Asking user to repeat...")

        answer = "Sorry, I couldn't understand. Could you please repeat that?"

        audio_file = generate_speech(
            text=answer,
            output_file="clarification_response.wav"
        )

        return {
            "success": True,
            "intent": "unclear",
            "transcript": transcript,
            "message": answer,
            "answer": answer,
            "audio_file": audio_file
        }

    # STEP 4: Expense recording
    elif intent == "expense_recording":

        print("\nRouting to expense extraction...")

        expenses = extract_expense(transcript)

        # Generate confirmation or clarification
        if expenses["needs_clarification"]:
            answer = expenses["clarification_question"]

        else:
            answer = (
                "Maine aapka expense samajh liya hai. "
                "Yeh backend ko saving ke liye bheja ja raha hai."
            )

        # Generate spoken response
        audio_file = generate_speech(
            text=answer,
            output_file="expense_response.wav"
        )

        return {
            "success": True,
            "intent": intent,
            "transcript": transcript,
            "transactions": expenses["transactions"],
            "needs_clarification": expenses["needs_clarification"],
            "clarification_question": expenses["clarification_question"],
            "answer": answer,
            "audio_file": audio_file
        }

    # STEP 5: Financial question
    elif intent == "financial_question":

        print("\nRouting to financial analysis...")

        result = process_financial_question(
            question=transcript,
            transactions=transactions,
            monthly_budget=monthly_budget
        )

        return {
            "success": True,
            "intent": intent,
            "transcript": transcript,
            "answer": result["answer"],
            "financial_data": result["financial_data"],
            "audio_file": result["audio_file"]
        }

    # STEP 6: General conversation
    elif intent == "general_conversation":

        print("\nRouting to general conversation...")

        answer = (
            "Namaste! Main PaisaBol hoon. "
            "Aap apne expenses record kar sakte hain "
            "ya apne budget ke baare mein mujhse pooch sakte hain."
        )

        audio_file = generate_speech(
            text=answer,
            output_file="general_response.wav"
        )

        return {
            "success": True,
            "intent": intent,
            "transcript": transcript,
            "answer": answer,
            "audio_file": audio_file
        }

    # STEP 7: Fallback
    print("\nUnable to process request.")

    return {
        "success": False,
        "intent": "unclear",
        "transcript": transcript,
        "message": "Unable to process your request."
    }