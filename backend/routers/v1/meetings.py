from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from config import settings
from dependencies import get_meeting_service
from schemas.meeting import (
    MeetingCreate,
    MeetingEndResponse,
    MeetingResponse,
    MeetingValidationResponse,
)
from services.meeting_service import MeetingService

router = APIRouter(prefix="/meetings", tags=["Meetings"])


@router.post("/", response_model=MeetingResponse, status_code=201)
def create_meeting(
    data: MeetingCreate,
    user_id: int = 1,
    service: MeetingService = Depends(get_meeting_service),
) -> MeetingResponse:
    """Create a new instant or scheduled meeting."""
    return service.create_meeting(data, user_id)


@router.get("/{meeting_id}/validate", response_model=MeetingValidationResponse)
def validate_meeting(
    meeting_id: str,
    service: MeetingService = Depends(get_meeting_service),
) -> MeetingValidationResponse:
    """Check whether a meeting exists and is joinable."""

    result = service.validate_meeting(meeting_id)
    if not result.get("valid"):
        raise HTTPException(status_code=404, detail="Meeting not found or is not active.")
    return result


@router.get("/upcoming", response_model=list[MeetingResponse])
def get_upcoming_meetings(
    user_id: int = 1,
    limit: int = 10,
    service: MeetingService = Depends(get_meeting_service),
) -> list[MeetingResponse]:
    """Return upcoming/scheduled meetings for the current user."""

    return service.get_upcoming(user_id, limit)


@router.get("/recent", response_model=list[MeetingResponse])
def get_recent_meetings(
    user_id: int = 1,
    limit: int = 10,
    service: MeetingService = Depends(get_meeting_service),
) -> list[MeetingResponse]:
    """Return recently ended meetings for the current user."""

    return service.get_recent(user_id, limit)


@router.put("/{meeting_id}/end", response_model=MeetingEndResponse)
def end_meeting(
    meeting_id: str,
    service: MeetingService = Depends(get_meeting_service),
) -> MeetingEndResponse:
    """End an active meeting."""

    result = service.end_meeting(meeting_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    return result
