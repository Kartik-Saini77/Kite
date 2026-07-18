from __future__ import annotations

from sqlalchemy.orm import Session

from models import Participant
from repositories.meeting_repository import MeetingRepository
from repositories.participant_repository import ParticipantRepository


class ParticipantService:
    def __init__(self, db: Session) -> None:
        self.repo = ParticipantRepository(db)
        self.meeting_repo = MeetingRepository(db)

    def join_meeting(
        self,
        meeting_id: str,
        display_name: str,
        user_id: int | None = None,
    ) -> Participant | None:
        """Add a participant to an active or scheduled meeting.

        The participant is assigned the ``'host'`` role when their
        ``user_id`` matches the meeting's ``host_id``; otherwise they
        receive the ``'participant'`` role.
        """

        meeting = self.meeting_repo.get_by_meeting_id(meeting_id)
        if meeting is None or meeting.status not in ("active", "scheduled"):
            return None

        role = "host" if user_id is not None and user_id == meeting.host_id else "participant"

        # If host joins a scheduled meeting, activate it
        if role == "host" and meeting.status == "scheduled":
            meeting.status = "active"
            self.meeting_repo.db.commit()

        # Prevent duplicate participants by returning existing active one
        existing_query = self.repo.db.query(Participant).filter(
            Participant.meeting_db_id == meeting.id,
            Participant.left_at.is_(None)
        )
        if user_id is not None:
            existing = existing_query.filter(Participant.user_id == user_id).first()
        else:
            existing = existing_query.filter(
                Participant.user_id.is_(None),
                Participant.display_name == display_name
            ).first()

        if existing:
            return existing

        participant_data: dict = {
            "meeting_db_id": meeting.id,
            "user_id": user_id,
            "display_name": display_name,
            "role": role,
        }

        return self.repo.add(participant_data)

    def get_participants(self, meeting_id: str) -> list[Participant] | None:
        """List all active participants for a meeting."""

        meeting = self.meeting_repo.get_by_meeting_id(meeting_id)
        if meeting is None:
            return None
        return self.repo.get_by_meeting(meeting.id)

    def toggle_mute(self, participant_id: int) -> Participant | None:
        """Toggle the mute state of a participant."""

        participant = self.repo.get_by_id(participant_id)
        if participant is None:
            return None
        return self.repo.toggle_mute(participant)

    def remove_participant(self, participant_id: int) -> bool:
        """Remove a participant from their meeting."""

        participant = self.repo.get_by_id(participant_id)
        if participant is None:
            return False
        self.repo.remove(participant)
        return True

    def mute_all(self, meeting_id: str) -> int | None:
        """Mute every non-host participant in a meeting."""

        meeting = self.meeting_repo.get_by_meeting_id(meeting_id)
        if meeting is None:
            return None
        return self.repo.mute_all(meeting.id)
