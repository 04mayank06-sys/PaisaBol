from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app import models, schemas
from app.deps import get_current_user


router = APIRouter()

password_hash = PasswordHash.recommended()


def create_access_token(user_id: int) -> str:

    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expires_at
    }

    return jwt.encode(
        payload,
        settings.SECRET_KEY,
        algorithm="HS256"
    )


@router.post(
    "/register",
    response_model=schemas.TokenResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    payload: schemas.UserRegister,
    db: Session = Depends(get_db)
):

    if not settings.SECRET_KEY:
        raise HTTPException(
            status_code=500,
            detail="Authentication is not configured."
        )

    email = payload.email.strip().lower()

    existing_user = db.query(models.User).filter(
        models.User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    user = models.User(
        name=payload.name.strip(),
        email=email,
        preferred_language=payload.preferred_language,
        password_hash=password_hash.hash(payload.password)
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not create your account."
        )

    token = create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }


@router.post(
    "/login",
    response_model=schemas.TokenResponse
)
def login(
    payload: schemas.UserLogin,
    db: Session = Depends(get_db)
):

    if not settings.SECRET_KEY:
        raise HTTPException(
            status_code=500,
            detail="Authentication is not configured."
        )

    email = payload.email.strip().lower()

    user = db.query(models.User).filter(
        models.User.email == email
    ).first()

    if (
        not user
        or not user.password_hash
        or not password_hash.verify(
            payload.password,
            user.password_hash
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password."
        )

    token = create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }


@router.get(
    "/me",
    response_model=schemas.UserResponse
)
def get_me(
    current_user: models.User = Depends(get_current_user)
):
    return current_user


@router.post("/logout")
def logout(
    current_user: models.User = Depends(get_current_user)
):
    # JWT access tokens are stateless.
    # The frontend must discard its token on logout.
    return {"message": "Logged out successfully."}

@router.put("/me", response_model=schemas.UserResponse)
def update_me(
    payload: schemas.ProfileUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    current_user.name = payload.name.strip()
    current_user.preferred_language = payload.preferred_language

    db.commit()
    db.refresh(current_user)

    return current_user