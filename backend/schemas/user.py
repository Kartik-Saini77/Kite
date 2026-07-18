from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class UserResponse(BaseModel):
    """Response schema for a user record."""

    id: int
    name: str
    email: str
    avatar_url: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
