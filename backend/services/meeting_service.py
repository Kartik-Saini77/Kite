from __future__ import annotations

import uuid

from sqlalchemy.orm import Session

from config import settings
from models import Meeting
from repositories.meeting_repository import MeetingRepository
from schemas.meeting import MeetingCreate


class MeetingService:
    """High-level meeting operations consumed by API route handlers."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = MeetingRepository(db)

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _generate_meeting_id() -> str:
        """Generate a human-friendly meeting ID in ``xxx-xxxx-xxx`` format."""

        raw = uuid.uuid4().hex[:10]
        return f"{raw[:3]}-{raw[3:7]}-{raw[7:10]}"

    def create_meeting(self, data: MeetingCreate, host_id: int) -> Meeting:
        """Create a new meeting.

        Generates a unique meeting ID, derives an invite link, and
        determines the initial status based on the meeting type.
        """

        meeting_id = self._generate_meeting_id()
        invite_link = f"{settings.FRONTEND_URL}/join?id={meeting_id}"
        status = "scheduled" if data.meeting_type == "scheduled" else "active"

        meeting_data: dict = {
            "meeting_id": meeting_id,
            "title": data.title,
            "description": data.description,
            "host_id": host_id,
            "meeting_type": data.meeting_type,
            "status": status,
            "scheduled_at": data.scheduled_at,
            "duration_minutes": data.duration_minutes,
            "invite_link": invite_link,
            "passcode": getattr(data, "passcode", None),
        }

        return self.repo.create(meeting_data)

    def validate_meeting(self, meeting_id: str) -> dict:
        """Check whether a meeting ID is valid and joinable."""

        meeting = self.repo.get_by_meeting_id(meeting_id)

        if meeting is None:
            return {
                "valid": False,
                "meeting": None,
                "detail": "Meeting not found.",
            }

        if meeting.status not in ("active", "scheduled"):
            return {
                "valid": False,
                "meeting": None,
                "detail": "Meeting has already ended.",
            }

        return {"valid": True, "meeting": meeting, "detail": None}

    def get_upcoming(self, host_id: int, limit: int = 10) -> list[Meeting]:
        """Return upcoming meetings for a host."""

        return self.repo.get_upcoming(host_id, limit)

    def get_recent(self, host_id: int, limit: int = 10) -> list[Meeting]:
        """Return recently ended meetings for a host."""
        return self.repo.get_recent(host_id, limit)

    def end_meeting(self, meeting_id: str) -> Meeting | None:
        """End an active or scheduled meeting."""

        meeting = self.repo.get_by_meeting_id(meeting_id)
        if meeting is None:
            return None
        return self.repo.end_meeting(meeting)
