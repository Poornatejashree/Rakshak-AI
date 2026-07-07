from typing import Generator, List, Union
from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
import jwt
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models.user import User, UserRole
from app.schemas.auth import TokenData
from app.core.errors import UnauthorizedException, ForbiddenException

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

def get_current_user(
    db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)
) -> User:
    try:
        payload = jwt.decode(
            token, settings.JWT_SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        username: str = payload.get("sub")
        role: str = payload.get("role")
        if username is None or role is None:
            raise UnauthorizedException(detail="Invalid token payload: missing sub or role")
        token_data = TokenData(username=username, role=role)
    except jwt.PyJWTError as exc:
        raise UnauthorizedException(detail="Could not validate credentials") from exc
        
    user = db.query(User).filter(User.email == token_data.username).first()
    if user is None:
        raise UnauthorizedException(detail="User not found")
    if not user.is_active:
        raise ForbiddenException(detail="Inactive user account")
    return user

class RoleChecker:
    def __init__(self, allowed_roles: List[Union[str, UserRole]]):
        # Store as string values to match user.role database field
        self.allowed_roles = [
            role.value if isinstance(role, UserRole) else str(role)
            for role in allowed_roles
        ]

    def __call__(self, current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in self.allowed_roles:
            raise ForbiddenException(
                detail=f"Operation not permitted for role: {current_user.role}. Required one of: {self.allowed_roles}"
            )
        return current_user

