"""
Database seed script.

Populates the database with a default user, sample past meetings with
participants, and upcoming scheduled meetings. The function is idempotent —
it skips seeding if data already exists.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta

from database import SessionLocal
from models import Meeting, Participant, User
from repositories.user_repository import UserRepository
from config import settings


def _generate_meeting_id() -> str:
    raw = uuid.uuid4().hex[:10]
    return f"{raw[:3]}-{raw[3:7]}-{raw[7:10]}"


def seed_database() -> None:
    """Seed the database with sample users, meetings, and participants.

    This function is idempotent: if users already exist it will return
    immediately without inserting duplicate data.
    """
    db = SessionLocal()
    try:
        user_repo = UserRepository(db)

        # Check if data already exists
        if user_repo.exists():
            print("[Seed] Database already seeded.")
            return

        # --- Default user ---------------------------------------------------
        default_user = User(name="Kartik", email="kartik@kite.app")
        db.add(default_user)
        db.flush()  # populate default_user.id

        # --- Past / ended meetings ------------------------------------------
        past_meetings_data = [
            {
                "title": "Team Standup",
                "days_ago": 1,
                "duration_minutes": 30,
                "participants": ["Kartik", "Priya Sharma"],
            },
            {
                "title": "Design Review",
                "days_ago": 3,
                "duration_minutes": 45,
                "participants": ["Kartik", "Alex Chen", "Maria Garcia"],
            },
            {
                "title": "Client Demo",
                "days_ago": 5,
                "duration_minutes": 60,
                "participants": ["Kartik", "James Wilson"],
            },
            {
                "title": "Sprint Retrospective",
                "days_ago": 7,
                "duration_minutes": 45,
                "participants": ["Kartik", "Priya Sharma", "Alex Chen", "Maria Garcia"],
            },
        ]

        now = datetime.utcnow()

        for meeting_info in past_meetings_data:
            meeting_id = _generate_meeting_id()
            started_at = now - timedelta(days=meeting_info["days_ago"])
            ended_at = started_at + timedelta(minutes=meeting_info["duration_minutes"])

            meeting = Meeting(
                meeting_id=meeting_id,
                title=meeting_info["title"],
                host_id=default_user.id,
                meeting_type="instant",
                status="ended",
                duration_minutes=meeting_info["duration_minutes"],
                invite_link=f"{settings.FRONTEND_URL.rstrip('/')}/join?id={meeting_id}",
                created_at=started_at,
                ended_at=ended_at,
            )
            db.add(meeting)
            db.flush()

            for idx, name in enumerate(meeting_info["participants"]):
                role = "host" if idx == 0 else "participant"
                user_id = default_user.id if name == "Kartik" else None
                participant = Participant(
                    meeting_db_id=meeting.id,
                    user_id=user_id,
                    display_name=name,
                    role=role,
                    is_muted=False,
                    is_video_on=True,
                    joined_at=started_at,
                    left_at=ended_at,
                )
                db.add(participant)

        # --- Upcoming / scheduled meetings -----------------------------------
        upcoming_meetings_data = [
            {
                "title": "Sprint Planning",
                "days_ahead": 1,
                "duration_minutes": 60,
            },
            {
                "title": "Architecture Review",
                "days_ahead": 3,
                "duration_minutes": 90,
            },
            {
                "title": "Weekly All-Hands",
                "days_ahead": 5,
                "duration_minutes": 30,
            },
        ]

        for meeting_info in upcoming_meetings_data:
            meeting_id = _generate_meeting_id()
            scheduled_at = now + timedelta(days=meeting_info["days_ahead"])

            meeting = Meeting(
                meeting_id=meeting_id,
                title=meeting_info["title"],
                host_id=default_user.id,
                meeting_type="scheduled",
                status="scheduled",
                scheduled_at=scheduled_at,
                duration_minutes=meeting_info["duration_minutes"],
                invite_link=f"{settings.FRONTEND_URL.rstrip('/')}/join?id={meeting_id}",
                created_at=now,
            )
            db.add(meeting)

        db.commit()
        print("[Seed] Database seeded with sample data.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
