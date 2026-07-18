from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from models import Participant


class ParticipantRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, participant_data: dict) -> Participant:
        """Create a new participant record."""

        participant = Participant(**participant_data)
        self.db.add(participant)
        self.db.commit()
        self.db.refresh(participant)
        return participant

    def get_by_meeting(self, meeting_db_id: int) -> list[Participant]:
        """Return all *currently active* participants for a meeting.

        Only participants whose ``left_at`` is ``None`` (i.e. still in
        the meeting) are returned.
        """

        return (
            self.db.query(Participant)
            .filter(
                Participant.meeting_db_id == meeting_db_id,
                Participant.left_at.is_(None),
            )
            .all()
        )

    def get_by_id(self, participant_id: int) -> Participant | None:
        """Fetch a participant by primary key."""

        return (
            self.db.query(Participant)
            .filter(Participant.id == participant_id)
            .first()
        )

    def remove(self, participant: Participant) -> None:
        """Mark a participant as having left the meeting.

        Sets ``left_at`` to the current UTC timestamp.
        """

        participant.left_at = datetime.now(timezone.utc)
        self.db.commit()

    def toggle_mute(self, participant: Participant) -> Participant:
        """Toggle the mute state of a participant."""

        participant.is_muted = not participant.is_muted
        self.db.commit()
        self.db.refresh(participant)
        return participant

    def mute_all(self, meeting_db_id: int, exclude_role: str = "host") -> int:
        """Mute every participant in a meeting except those with the excluded role."""

        count = (
            self.db.query(Participant)
            .filter(
                Participant.meeting_db_id == meeting_db_id,
                Participant.role != exclude_role,
                Participant.left_at.is_(None),
                Participant.is_muted.is_(False),
            )
            .update({Participant.is_muted: True}, synchronize_session="fetch")
        )
        self.db.commit()
        return count
