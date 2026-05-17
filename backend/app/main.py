from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded

from app.api.v1.router import router as api_v1_router
from app.core.config import settings
from app.core.rate_limit import limiter, rate_limit_exceeded_handler

app = FastAPI(
    title="Salatu API",
    version="1.0.0",
    description="API de coordination collective de prières",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
origins = [
    "http://localhost:5173",
    # Vous pourrez ajouter le domaine de votre site en production plus tard ici
    # "https://mon-super-site.com",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_v1_router, prefix="/api/v1")


@app.get("/health")
async def health():
    return {"status": "ok"}
