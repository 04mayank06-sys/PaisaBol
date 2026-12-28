import re
from datetime import datetime
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Response
from sqlalchemy.orm import Session
import base64
from app.database import get_db
from app.deps import get_current_user
from app import models, schemas
from app.services import ai_service
from app.routers.analytics import get_monthly_summary

router = APIRouter()
def _generate_audio_payload(text: str, language: str = "hi-IN") -> dict:
    try:
        audio_bytes = ai_service.generate_speech(text, language=language)

        return {
            "audio_base64": base64.b64encode(audio_bytes).decode("utf-8"),
            "audio_mime": "audio/wav",
        }

    except Exception as e:
        print(f"Warning: TTS generation failed: {e}")
        return {}

ADD_SPENT_PATTERN = re.compile(
    r"\b(add|spent|spend|paid|log|record|kharch|lagaye|diye)\b",
    re.IGNORECASE,
)


def _build_enriched_context(month: str, db: Session, current_user: models.User) -> dict:
    summary = get_monthly_summary(month=month, db=db, current_user=current_user)
    total_budget = float(summary.get("total_budget") or 0)
    total_expense = float(summary.get("total_expense") or 0)
    return {
        **summary,
        "remaining_budget": round(max(0.0, total_budget - total_expense), 2),
        "budget_used_percent": round((total_expense / total_budget) * 100, 2) if total_budget > 0 else 0.0,
    }


@router.post("/extract-expense", response_model=schemas.ExtractedExpenseData)
def extract_expense_from_text(
    payload: schemas.ExtractExpenseRequest,
    current_user: models.User = Depends(get_current_user),
):
    extracted = ai_service.extract_expense(payload.text)
    return extracted


@router.post("/voice-expense")
async def process_voice_expense(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    content_type = file.content_type or ""
    filename = (file.filename or "").lower()

    if not content_type.startswith("audio/") and not filename.endswith(
        (".wav", ".mp3", ".m4a", ".ogg", ".webm")
    ):
        raise HTTPException(
            status_code=400,
            detail="Uploaded file must be an audio file."
        )

    # STEP 1: Transcribe audio
    audio_bytes = await file.read()
    transcript = ai_service.transcribe_audio(audio_bytes)

    # STEP 2: Detect intent
    intent_result = ai_service.detect_user_intent(transcript)

    detected_intent = intent_result["intent"]
    detected_language = intent_result.get("language", "english")

    tts_language = {
        "english": "en-IN",
        "hindi": "hi-IN",
        "hinglish": "hi-IN",
    }.get(detected_language, "en-IN")

    # STEP 3: Expense recording
    if detected_intent == "expense_recording":

        extracted = ai_service.extract_expense(transcript)
        amount = float(extracted.get("amount") or 0.0)

        if amount <= 0:
            ai_reply = (
                "I couldn't identify the expense amount. "
                "Could you please repeat it?"
            )

            return {
                "intent": "expense_recording",
                "transcript": transcript,
                "extracted_data": extracted,
                "ai_response": ai_reply,
                **_generate_audio_payload(ai_reply, tts_language),
            }

        confirmation_prompts = {
            "english": (
                f"Detected ₹{amount:g} for "
                f"{extracted.get('description') or extracted.get('category')}. "
                "Please review and confirm before saving."
            ),
            "hindi": (
                f"₹{amount:g} का खर्च "
                f"{extracted.get('description') or extracted.get('category')} "
                "के लिए दर्ज किया गया है। सेव करने से पहले कृपया जाँच लें।"
            ),
            "hinglish": (
                f"₹{amount:g} "
                f"{extracted.get('description') or extracted.get('category')} "
                "ke liye detect kiye gaye hain. "
                "Save karne se pehle please review aur confirm karein."
            ),
        }

        ai_reply = confirmation_prompts.get(
            detected_language,
            confirmation_prompts["english"]
        )

        return {
            "intent": "expense_recording",
            "transcript": transcript,
            "extracted_data": extracted,
            "ai_response": ai_reply,
            **_generate_audio_payload(ai_reply, tts_language),
        }

    # STEP 4: Financial question
    elif detected_intent == "financial_question":

        target_month = datetime.now().strftime("%Y-%m")

        enriched_context = _build_enriched_context(
            target_month, db, current_user
        )

        ai_reply = ai_service.generate_financial_insight(
            context=enriched_context,
            user_message=transcript,
        )

        convo = models.Conversation(
            user_id=current_user.id,
            message=transcript,
            response=ai_reply,
        )

        db.add(convo)
        db.commit()

        return {
            "intent": "financial_question",
            "transcript": transcript,
            "extracted_data": None,
            "ai_response": ai_reply,
            "context_used": enriched_context,
            **_generate_audio_payload(ai_reply, tts_language),
        }

    # STEP 5: General conversation
    elif detected_intent == "general_conversation":

        ai_reply = ai_service.generate_general_response(
            user_message=transcript,
            language=detected_language,
        )

        convo = models.Conversation(
            user_id=current_user.id,
            message=transcript,
            response=ai_reply,
        )

        db.add(convo)
        db.commit()

        return {
            "intent": "general_conversation",
            "transcript": transcript,
            "extracted_data": None,
            "ai_response": ai_reply,
            **_generate_audio_payload(ai_reply, tts_language),
        }

    # STEP 6: Unclear intent
    else:

        ai_reply = (
            "Sorry, I couldn't understand that. "
            "Could you please repeat?"
        )

        return {
            "intent": "unclear",
            "transcript": transcript,
            "extracted_data": None,
            "ai_response": ai_reply,
            **_generate_audio_payload(ai_reply, tts_language),
        }

@router.post("/chat", response_model=schemas.AIChatResponse)
def ai_money_coach_chat(
    payload: schemas.AIChatRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    target_month = payload.month or datetime.now().strftime("%Y-%m")
    msg = (payload.message or "").strip()

    if not msg:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    # STEP 1: Detect intent
    intent_result = ai_service.detect_user_intent(msg)

    detected_intent = intent_result["intent"]
    detected_language = intent_result.get("language", "english")

    added_tx = None

    # STEP 2: Expense recording
    if detected_intent == "expense_recording":

        extracted = ai_service.extract_expense(msg) or {}
        amount = float(extracted.get("amount") or 0.0)

        if amount > 0:

            tx_type = (
                "income"
                if str(extracted.get("transaction_type", "")).lower() == "income"
                else "expense"
            )

            category = str(
                extracted.get("category") or "other"
            ).strip() or "other"

            description = str(
                extracted.get("description") or msg
            ).strip()

            tx_date = str(
                extracted.get("date") or f"{target_month}-01"
            )

            if not tx_date.startswith(target_month):
                tx_date = datetime.now().strftime("%Y-%m-%d")

            added_tx = models.Transaction(
                user_id=current_user.id,
                amount=amount,
                currency="INR",
                category=category,
                description=description,
                transaction_type=tx_type,
                date=tx_date,
            )

            db.add(added_tx)
            db.commit()
            db.refresh(added_tx)

            ai_reply = (
                f"Your {tx_type} of ₹{amount:g} for "
                f"{description} has been recorded successfully."
            )

        else:
            ai_reply = (
                "I couldn't identify the amount clearly. "
                "Could you please provide the amount again?"
            )

    # STEP 3: Financial question
    elif detected_intent == "financial_question":

        enriched_context = _build_enriched_context(
            target_month, db, current_user
        )

        ai_reply = ai_service.generate_financial_insight(
            context=enriched_context,
            user_message=msg,
        )

    # STEP 4: General conversation
    elif detected_intent == "general_conversation":

        ai_reply = ai_service.generate_general_response(
            user_message=msg,
            language=detected_language,
        )

    # STEP 5: Unclear intent
    else:

        enriched_context = {}

        ai_reply = (
            "Sorry, I couldn't understand that. "
            "Could you please rephrase your message?"
        )

    # STEP 6: Save conversation
    convo = models.Conversation(
        user_id=current_user.id,
        message=msg,
        response=ai_reply,
    )

    db.add(convo)
    db.commit()

    # STEP 7: Return response
    if detected_intent != "unclear" and detected_intent != "financial_question":
        enriched_context = _build_enriched_context(
            target_month, db, current_user
        )

    return {
        "user_message": msg,
        "ai_response": ai_reply,
        "context_used": enriched_context,
    }

@router.post("/speak")
def text_to_speech(payload: schemas.AISpeakRequest):
    audio_bytes = ai_service.generate_speech(payload.text, language=payload.language)
    return Response(content=audio_bytes, media_type="audio/wav")