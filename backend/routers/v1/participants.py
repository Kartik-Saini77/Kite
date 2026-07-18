from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from dependencies import get_participant_service
from schemas.participant import (
    JoinMeetingRequest,
    MuteAllResponse,
    ParticipantMuteResponse,
    ParticipantResponse,
)
from services.participant_service import ParticipantService

router = APIRouter(prefix="/meetings", tags=["Participants"])


@router.post("/{meeting_id}/join", response_model=ParticipantResponse)
def join_meeting(
    meeting_id: str,
    data: JoinMeetingRequest,
    service: ParticipantService = Depends(get_participant_service),
) -> ParticipantResponse:
    """Join an active meeting as a participant."""

    result = service.join_meeting(meeting_id, data.display_name, data.user_id)
    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found or is not active.",
        )
    return result


@router.get("/{meeting_id}/participants", response_model=list[ParticipantResponse])
def list_participants(
    meeting_id: str,
    service: ParticipantService = Depends(get_participant_service),
) -> list[ParticipantResponse]:
    """List all current participants of a meeting."""

    result = service.get_participants(meeting_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    return result


@router.put(
    "/{meeting_id}/participants/{participant_id}/mute",
    response_model=ParticipantMuteResponse,
)
def toggle_mute(
    meeting_id: str,
    participant_id: int,
    service: ParticipantService = Depends(get_participant_service),
) -> ParticipantMuteResponse:
    """Toggle the mute state of a participant."""

    result = service.toggle_mute(participant_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Participant not found.")
    return result


@router.delete("/{meeting_id}/participants/{participant_id}")
def remove_participant(
    meeting_id: str,
    participant_id: int,
    service: ParticipantService = Depends(get_participant_service),
) -> dict[str, str]:
    """Remove a participant from a meeting."""

    success = service.remove_participant(participant_id)
    if not success:
        raise HTTPException(status_code=404, detail="Participant not found.")
    return {"detail": "Participant removed."}


@router.put("/{meeting_id}/mute-all", response_model=MuteAllResponse)
def mute_all(
    meeting_id: str,
    service: ParticipantService = Depends(get_participant_service),
) -> MuteAllResponse:
    """Mute all participants in a meeting."""

    result = service.mute_all(meeting_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    return result
