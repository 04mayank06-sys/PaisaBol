from fastapi import Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app import models


def get_current_user(db: Session = Depends(get_db)) -> models.User:
    """
    Demo user dependency:
    Fetches the demo user, or auto-creates one if it doesn't exist yet.
    When ready for real Auth (JWT), just change this function!
    """
    user = db.query(models.User).filter(models.User.email == settings.DEMO_USER_EMAIL).first()
    if not user:
        user = models.User(
            name="Garv Rajput",
            email=settings.DEMO_USER_EMAIL,
            preferred_language="hi-IN"
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user