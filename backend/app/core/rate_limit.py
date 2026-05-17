from fastapi import Request
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address


def get_identifier(request: Request) -> str:
    """Client identifier for rate limiting, proxy-aware."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    return get_remote_address(request)


# storage_uri="memory://" — single-process only.
# For prod with multiple workers, switch to storage_uri="redis://..."
limiter = Limiter(
    key_func=get_identifier,
    default_limits=[],
    storage_uri="memory://",
)


def reset_limits() -> None:
    """Reset all in-memory counters. For tests only."""
    try:
        limiter._limiter.storage.reset()
    except Exception:
        pass


async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    retry_after = int(exc.retry_after) if hasattr(exc, "retry_after") else 60
    return JSONResponse(
        status_code=429,
        content={
            "detail": {
                "code": "RATE_LIMIT_EXCEEDED",
                "message": "Trop de tentatives. Veuillez patienter avant de réessayer.",
                "retry_after_seconds": retry_after,
            }
        },
        headers={"Retry-After": str(retry_after)},
    )
