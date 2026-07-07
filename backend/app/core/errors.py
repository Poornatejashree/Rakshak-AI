from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import IntegrityError
from app.core.logging import logger

class APIException(Exception):
    """Base API Exception class."""
    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    detail: str = "An unexpected error occurred"
    error_code: str = "INTERNAL_SERVER_ERROR"

    def __init__(self, detail: str = None, status_code: int = None, error_code: str = None, details: dict = None):
        if detail is not None:
            self.detail = detail
        if status_code is not None:
            self.status_code = status_code
        if error_code is not None:
            self.error_code = error_code
        self.details = details or {}
        super().__init__(self.detail)

class BadRequestException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    error_code = "BAD_REQUEST"
    detail = "Bad request parameters"

class UnauthorizedException(APIException):
    status_code = status.HTTP_401_UNAUTHORIZED
    error_code = "UNAUTHORIZED"
    detail = "Not authenticated"

class ForbiddenException(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    error_code = "FORBIDDEN"
    detail = "Access denied"

class NotFoundException(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    error_code = "NOT_FOUND"
    detail = "Resource not found"

class ConflictException(APIException):
    status_code = status.HTTP_409_CONFLICT
    error_code = "CONFLICT"
    detail = "Resource conflict occurred"

# Exception handlers
async def api_exception_handler(request: Request, exc: APIException) -> JSONResponse:
    """Handles all APIException subclasses and returns standard JSON payload."""
    logger.warning(f"APIException ({exc.error_code}): {exc.detail} on {request.url.path} with details={exc.details}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": exc.error_code,
                "message": exc.detail,
                "details": exc.details,
            }
        }
    )

async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Handles Pydantic request validation exceptions."""
    logger.warning(f"ValidationError on {request.url.path}: {exc.errors()}")
    # Format Pydantic errors to be client-friendly
    formatted_errors = {}
    for error in exc.errors():
        loc = ".".join(str(x) for x in error["loc"][1:]) if len(error["loc"]) > 1 else str(error["loc"][0])
        formatted_errors[loc] = error["msg"]

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "success": False,
            "error": {
                "code": "VALIDATION_ERROR",
                "message": "Validation failed for request parameters",
                "details": formatted_errors,
            }
        }
    )

async def sqlalchemy_integrity_handler(request: Request, exc: IntegrityError) -> JSONResponse:
    """Handles database integrity errors, such as unique constraints."""
    logger.error(f"Database IntegrityError on {request.url.path}: {str(exc.orig)}")
    
    # Try to identify duplicate key constraints
    detail_msg = "Database integrity constraint violated"
    error_code = "DATABASE_INTEGRITY_ERROR"
    status_code = status.HTTP_400_BAD_REQUEST
    
    err_str = str(exc.orig).lower()
    if "unique" in err_str or "duplicate" in err_str:
        detail_msg = "A record with this field value already exists."
        error_code = "RECORD_ALREADY_EXISTS"
        status_code = status.HTTP_409_CONFLICT

    return JSONResponse(
        status_code=status_code,
        content={
            "success": False,
            "error": {
                "code": error_code,
                "message": detail_msg,
                "details": {}
            }
        }
    )

async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all handler for any unhandled standard Exception."""
    logger.exception(f"Unhandled Exception on {request.url.path}: {str(exc)}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "An internal server error occurred.",
                "details": {}
            }
        }
    )

from starlette.exceptions import HTTPException as StarletteHTTPException

async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    """Handles standard Starlette HTTPExceptions (e.g. 401 from OAuth2Bearer, 404, 405)."""
    logger.warning(f"HTTPException: {exc.detail} on {request.url.path} with status={exc.status_code}")
    
    error_code = "HTTP_ERROR"
    if exc.status_code == status.HTTP_401_UNAUTHORIZED:
        error_code = "UNAUTHORIZED"
    elif exc.status_code == status.HTTP_403_FORBIDDEN:
        error_code = "FORBIDDEN"
    elif exc.status_code == status.HTTP_404_NOT_FOUND:
        error_code = "NOT_FOUND"

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": error_code,
                "message": exc.detail,
                "details": {}
            }
        }
    )

