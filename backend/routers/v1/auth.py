from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from dependencies import get_user_service
from schemas.user import UserResponse
from services.user_service import UserService

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(BaseModel):
    name: str
    email: str


@router.post("/login", response_model=UserResponse)
def login(
    data: LoginRequest,
    service: UserService = Depends(get_user_service),
) -> UserResponse:
    """Login or register a new user."""
    return service.login(data.name, data.email)
