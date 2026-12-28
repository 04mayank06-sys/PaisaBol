from fastapi import Depends
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.config import settings
from app import models


def get_current_user(db: Session = Depends(get_db)) -> models.User:
    """
    Fetches the demo user or creates one if it doesn't exist.
    """

    user = db.query(models.User).filter(
        models.User.email == settings.DEMO_USER_EMAIL
    ).first()

    if user:
        return user

    user = models.User(
        name="Garv Rajput",
        email=settings.DEMO_USER_EMAIL,
        preferred_language="hi-IN"
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
        return user

    except IntegrityError:
        db.rollback()

        # Another request may have created the user simultaneously.
        user = db.query(models.User).filter(
            models.User.email == settings.DEMO_USER_EMAIL
        ).first()

        if user:
            return user

        raise
