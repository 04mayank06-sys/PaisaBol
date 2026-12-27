from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Response
from sqlalchemy.orm import Session
from datetime import datetime

from app.database import get_db
from app.deps import get_current_user
from app import models, schemas
from app.services import ai_service
from app.routers.analytics import get_monthly_summary

router = APIRouter()


@router.post("/extract-expense", response_model=schemas.ExtractedExpenseData)
def extract_expense_from_text(
    payload: schemas.ExtractExpenseRequest,
    current_user: models.User = Depends(get_current_user),
):
    extracted = ai_service.extract_expense(payload.text)
    return extracted


@router.post("/voice-expense", response_model=schemas.VoiceExpenseResponse)
async def process_voice_expense(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
):
    if not file.content_type.startswith("audio/") and not file.filename.endswith((".wav", ".mp3", ".m4a", ".ogg", ".webm")):
        raise HTTPException(status_code=400, detail="Uploaded file must be an audio file.")

    audio_bytes = await file.read()
    transcript = ai_service.transcribe_audio(audio_bytes)
    extracted = ai_service.extract_expense(transcript)

    return {
        "transcript": transcript,
        "extracted_data": extracted,
    }


@router.post("/chat", response_model=schemas.AIChatResponse)
def ai_money_coach_chat(
    payload: schemas.AIChatRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    target_month = payload.month or datetime.now().strftime("%Y-%m")

    # Fetch calculated monthly summary in Python
    summary = get_monthly_summary(month=target_month, db=db, current_user=current_user)

    # Ask AI for advice based on exact numbers
    ai_reply = ai_service.generate_financial_insight(context=summary, user_message=payload.message)

    # Save conversation log in database
    convo = models.Conversation(
        user_id=current_user.id,
        message=payload.message,
        response=ai_reply
    )
    db.add(convo)
    db.commit()

    return {
        "user_message": payload.message,
        "ai_response": ai_reply,
        "context_used": summary,
    }


@router.post("/speak")
def text_to_speech(payload: schemas.AISpeakRequest):
    audio_bytes = ai_service.generate_speech(payload.text, language=payload.language)
    return Response(content=audio_bytes, media_type="audio/wav")