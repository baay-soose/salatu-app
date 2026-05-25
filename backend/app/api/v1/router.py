from fastapi import APIRouter

from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.communities import router as communities_router
from app.api.v1.endpoints.contributions import router as contributions_router
from app.api.v1.endpoints.notifications import router as notifications_router
from app.api.v1.endpoints.prayer_sessions import router as prayer_sessions_router

router = APIRouter()
router.include_router(auth_router)
router.include_router(communities_router)
router.include_router(prayer_sessions_router)
router.include_router(contributions_router)
router.include_router(notifications_router)
