from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_

from models import Meeting, Participant


class MeetingRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, meeting_data: dict) -> Meeting:
        """Create a new meeting record."""

        meeting = Meeting(**meeting_data)
        self.db.add(meeting)
        self.db.commit()
        self.db.refresh(meeting)
        return meeting

    def get_by_meeting_id(self, meeting_id: str) -> Meeting | None:
        """Look up a meeting by its human-readable meeting ID string."""

        return (
            self.db.query(Meeting)
            .filter(Meeting.meeting_id == meeting_id)
            .first()
        )

    def get_upcoming(self, host_id: int, limit: int = 10) -> list[Meeting]:
        """Retrieve upcoming meetings for a given host.

        Includes meetings that are either *scheduled* (with a future
        ``scheduled_at``) or *active* instant meetings (``scheduled_at``
        is ``None``).  Results are eager-loaded with participants and
        ordered by ``scheduled_at`` ascending (``NULL`` values last).
        """

        now = datetime.now(timezone.utc)
        return (
            self.db.query(Meeting)
            .options(joinedload(Meeting.participants))
            .filter(
                Meeting.host_id == host_id,
                Meeting.status.in_(["scheduled", "active"]),
            )
            .filter(
                (Meeting.scheduled_at >= now) | (Meeting.scheduled_at.is_(None))
            )
            .order_by(Meeting.scheduled_at.asc().nullslast())
            .limit(limit)
            .all()
        )

    def get_recent(self, host_id: int, limit: int = 10) -> list[Meeting]:
        """Retrieve recently ended meetings for a given host.

        Results are eager-loaded with participants and ordered by
        ``ended_at`` descending (most recent first).
        """

        return (
            self.db.query(Meeting)
            .options(joinedload(Meeting.participants))
            .filter(
                Meeting.status == "ended",
                or_(
                    Meeting.host_id == host_id,
                    Meeting.participants.any(Participant.user_id == host_id)
                )
            )
            .order_by(Meeting.ended_at.desc())
            .limit(limit)
            .all()
        )

    def end_meeting(self, meeting: Meeting) -> Meeting:
        """Mark a meeting as ended.

        Sets ``status`` to ``'ended'`` and records the current UTC
        timestamp in ``ended_at``.
        """

        meeting.status = "ended"
        meeting.ended_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(meeting)
        return meeting
