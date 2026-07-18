from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict

from schemas.participant import ParticipantResponse


class MeetingBase(BaseModel):
    """Shared base fields for meeting creation and responses."""

    title: str
    description: Optional[str] = None


class MeetingCreate(MeetingBase):
    """Request body for creating a new meeting."""

    meeting_type: str = "instant"
    scheduled_at: Optional[datetime] = None
    duration_minutes: int = 60


class MeetingValidation(BaseModel):
    """Lightweight meeting data returned during meeting validation checks."""

    meeting_id: str
    title: str
    status: str
    host_id: int
    meeting_type: str

    model_config = ConfigDict(from_attributes=True)


class MeetingValidationResponse(BaseModel):
    """Response wrapper for meeting validation results."""

    valid: bool
    meeting: Optional[MeetingValidation] = None
    detail: Optional[str] = None


class MeetingResponse(MeetingBase):
    """Full meeting response including participants list."""

    id: int
    meeting_id: str
    host_id: int
    meeting_type: str
    status: str
    scheduled_at: Optional[datetime]
    duration_minutes: int
    invite_link: str
    passcode: Optional[str]
    created_at: datetime
    ended_at: Optional[datetime]
    participants: list[ParticipantResponse] = []

    model_config = ConfigDict(from_attributes=True)


class MeetingEndResponse(BaseModel):
    """Response returned after ending a meeting."""

    meeting_id: str
    status: str
    ended_at: datetime


MeetingResponse.model_rebuild()
