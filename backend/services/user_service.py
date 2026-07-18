from __future__ import annotations

from sqlalchemy.orm import Session

from models import User
from repositories.user_repository import UserRepository


class UserService:
    def __init__(self, db: Session) -> None:
        self.repo = UserRepository(db)

    def get_current_user(self, user_id: int) -> User | None:
        """Retrieve a user by their ID."""

        return self.repo.get_by_id(user_id)

    def login(self, name: str, email: str) -> User:
        """Login or register a user by email."""

        user = self.repo.get_by_email(email)
        if user is None:
            user = self.repo.create(name=name, email=email)
        return user
