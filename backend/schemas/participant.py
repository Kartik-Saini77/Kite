from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class JoinMeetingRequest(BaseModel):
    """Request body for a user joining a meeting."""

    display_name: str
    user_id: Optional[int] = None


class ParticipantResponse(BaseModel):
    """Response schema for a single participant in a meeting."""

    id: int
    display_name: str
    role: str
    is_muted: bool
    is_video_on: bool
    joined_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ParticipantMuteResponse(BaseModel):
    """Response schema after toggling a participant's mute state."""

    id: int
    display_name: str
    is_muted: bool


class MuteAllResponse(BaseModel):
    """Response schema after muting all participants in a meeting."""

    detail: str
    muted_count: int
