"""
SQLAlchemy ORM models for the Kite application.

Defines the core data models:
- User: application users who can host or join meetings
- Meeting: video conference sessions with metadata and status tracking
- Participant: join records linking users to meetings with per-session state
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class User(Base):
    """A registered Kite user who can host and participate in meetings."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    hosted_meetings: Mapped[list[Meeting]] = relationship(
        "Meeting", back_populates="host", cascade="all, delete-orphan"
    )
    participations: Mapped[list[Participant]] = relationship(
        "Participant", back_populates="user", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<User(id={self.id}, name='{self.name}', email='{self.email}')>"


class Meeting(Base):
    """A video conference meeting session with scheduling and status metadata."""

    __tablename__ = "meetings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    meeting_id: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    host_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    meeting_type: Mapped[str] = mapped_column(String(20), default="instant", nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False)
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    invite_link: Mapped[str] = mapped_column(String, nullable=False)
    passcode: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Relationships
    host: Mapped[User] = relationship("User", back_populates="hosted_meetings")
    participants: Mapped[list[Participant]] = relationship(
        "Participant", back_populates="meeting", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Meeting(id={self.id}, meeting_id='{self.meeting_id}', status='{self.status}')>"


class Participant(Base):
    """A participant record linking a user to a specific meeting session.

    Tracks per-session state such as mute status, video toggle, and join/leave times.
    The `user_id` is nullable to support anonymous/guest participants.
    """

    __tablename__ = "participants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    meeting_db_id: Mapped[int] = mapped_column(Integer, ForeignKey("meetings.id"), nullable=False)
    user_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="participant", nullable=False)
    is_muted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_video_on: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    joined_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    left_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Relationships
    meeting: Mapped[Meeting] = relationship("Meeting", back_populates="participants")
    user: Mapped[User | None] = relationship("User", back_populates="participations")

    def __repr__(self) -> str:
        return f"<Participant(id={self.id}, display_name='{self.display_name}', role='{self.role}')>"
