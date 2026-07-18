from __future__ import annotations

from typing import Generator

from fastapi import Depends
from sqlalchemy.orm import Session

from services.meeting_service import MeetingService
from services.participant_service import ParticipantService
from services.user_service import UserService


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy database session."""
    from database import SessionLocal

    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_meeting_service(
    db: Session = Depends(get_db),
) -> MeetingService:
    """Provide a MeetingService instance scoped to the current request."""

    return MeetingService(db)


def get_user_service(
    db: Session = Depends(get_db),
) -> UserService:
    """Provide a UserService instance scoped to the current request."""

    return UserService(db)


def get_participant_service(
    db: Session = Depends(get_db),
) -> ParticipantService:
    """Provide a ParticipantService instance scoped to the current request."""

    return ParticipantService(db)
