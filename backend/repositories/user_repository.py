from __future__ import annotations

from sqlalchemy.orm import Session

from models import User


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, user_id: int) -> User | None:
        """Fetch a user by primary key."""

        return self.db.query(User).filter(User.id == user_id).first()

    def get_by_email(self, email: str) -> User | None:
        """Fetch a user by email."""

        return self.db.query(User).filter(User.email == email).first()

    def create(self, name: str, email: str, avatar_url: str | None = None) -> User:
        """Create and persist a new user."""

        user = User(name=name, email=email, avatar_url=avatar_url)
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def exists(self) -> bool:
        """Check whether at least one user exists in the database.

        Used during application startup to determine if the seed data
        has already been inserted.
        """

        return self.db.query(User).first() is not None
