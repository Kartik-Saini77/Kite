from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from config import settings
from dependencies import get_user_service
from schemas.user import UserResponse
from services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/{user_id}", response_model=UserResponse)
def get_user_by_id(
    user_id: int,
    service: UserService = Depends(get_user_service),
) -> UserResponse:
    """Return the profile of the requested user."""

    user = service.get_current_user(user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    return user
